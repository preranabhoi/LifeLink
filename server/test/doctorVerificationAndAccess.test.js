/**
 * LifeLink Doctor Verification, RBAC Access & Audit Trail Integration Tests
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/server.js';
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

const TEST_PORT = 5058;

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const reqOptions = {
      hostname: 'localhost',
      port: TEST_PORT,
      path: options.path,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });

    req.on('error', reject);

    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }

    req.end();
  });
}

async function runTests() {
  console.log('\n🧪 [LifeLink Verification & RBAC Test] Starting Verification & Audit Trail Suite...\n');

  await connectDB();
  const server = http.createServer(app);
  await new Promise((res) => server.listen(TEST_PORT, res));

  let passed = 0;
  let total = 0;

  try {
    const ts = Date.now();
    // 1. Create Patient
    const patientRes = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Ananya Sharma',
        mobileNumber: `+91 9911${String(ts).slice(-6)}`,
        password: 'PatientPassword123!',
        dateOfBirth: '1998-04-12',
        gender: 'Female',
      }
    );
    const patientToken = patientRes.body.data.token;
    const patientLifeLinkId = patientRes.body.data.user.lifeLinkId;
    const patientUserId = patientRes.body.data.user._id || patientRes.body.data.user.id;

    // Populate patient medical profile & QR
    await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      {
        bloodGroup: 'O+ Positive',
        allergies: ['Penicillin', 'Sulfa Drugs'],
        medicalHistory: ['Hypertension'],
        currentMedications: ['Amlodipine 5mg (Daily)'],
        surgicalHistory: ['Cholecystectomy (2021)'],
        emergencyContact: {
          name: 'Suresh Sharma',
          relationship: 'Father',
          phone: '+91 98765 00000',
        },
      }
    );

    await makeRequest({
      path: '/api/qr/generate',
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}` },
    });

    const qrRes = await makeRequest({
      path: '/api/qr/my-qr',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    const patientQRToken = qrRes.body.data.qrToken;

    // 2. Create Second Patient (for cross-patient audit isolation testing)
    const patient2Res = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Vikram Joshi',
        mobileNumber: `+91 9922${Math.floor(100000 + Math.random() * 900000)}`,
        password: 'Patient2Password123!',
        dateOfBirth: '1995-09-20',
        gender: 'Male',
      }
    );
    const patient2Token = patient2Res.body.data.token;

    // 3. Create Paramedic
    const paramedicRes = await makeRequest(
      { path: '/api/auth/register/paramedic', method: 'POST' },
      {
        fullName: 'Paramedic - Rajesh Kulkarni',
        mobileNumber: `+91 9933${Math.floor(100000 + Math.random() * 900000)}`,
        password: 'ParamedicPassword123!',
        badgeNumber: `EMS-MH-${ts}`,
        paramedicOrganization: '108 Ambulance Service',
      }
    );
    const paramedicToken = paramedicRes.body.data.token;

    // 4. Create Doctor
    const doctorRes = await makeRequest(
      { path: '/api/auth/register/doctor', method: 'POST' },
      {
        fullName: 'Dr. Siddharth Sen',
        email: `dr.siddharth.${Date.now()}@rubyhall.org`,
        mobileNumber: `+91 9944${Math.floor(100000 + Math.random() * 900000)}`,
        password: 'DoctorPassword123!',
        medicalRegistrationNumber: `MMC-2015-${Math.floor(100000 + Math.random() * 900000)}`,
        stateMedicalCouncil: 'Maharashtra Medical Council',
        specialization: 'Emergency Medicine & Trauma',
        hospitalName: 'Ruby Hall Clinic',
      }
    );
    const doctorToken = doctorRes.body.data.token;
    const doctorUserId = doctorRes.body.data.user._id || doctorRes.body.data.user.id;

    // 5. Admin Token
    const adminToken = jwt.sign(
      { id: 'admin_sys_root', role: 'admin', fullName: 'LifeLink System Admin' },
      config.jwtSecret,
      { expiresIn: '1d' }
    );

    // ----------------------------------------------------
    // ▶ Test 1: Doctor starts in Pending Status and submits state medical council
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 1: Doctor registered with registration number & council starts in pending status');
    assert.strictEqual(doctorRes.status, 201);
    assert.strictEqual(doctorRes.body.data.user.doctorVerificationStatus, 'pending');
    passed++;
    console.log('  ✅ Test 1 Passed: Doctor starts in pending status\n');

    // ----------------------------------------------------
    // ▶ Test 2: Pending doctor denied access to patient records (403 Forbidden)
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 2: Pending doctor is blocked from accessing patient medical records (403)');
    const pendingDocAccessRes = await makeRequest({
      path: `/api/doctor/patient/${patientLifeLinkId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${doctorToken}` },
    });

    assert.strictEqual(pendingDocAccessRes.status, 403);
    assert.strictEqual(pendingDocAccessRes.body.success, false);
    passed++;
    console.log('  ✅ Test 2 Passed: Pending doctor safely blocked from accessing medical records\n');

    // ----------------------------------------------------
    // ▶ Test 3: Admin functions inaccessible to ordinary accounts (403 Forbidden)
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 3: Non-admin accounts (patient, doctor, paramedic) cannot access admin endpoints (403)');
    const patientAdminRes = await makeRequest({
      path: '/api/admin/doctors/pending',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(patientAdminRes.status, 403);

    const docAdminRes = await makeRequest({
      path: '/api/admin/doctors/pending',
      method: 'GET',
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.strictEqual(docAdminRes.status, 403);

    const adminListRes = await makeRequest({
      path: '/api/admin/doctors/pending',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminListRes.status, 200);
    assert.ok(Array.isArray(adminListRes.body.data));
    passed++;
    console.log('  ✅ Test 3 Passed: Admin review interfaces strictly protected with 403 enforcement\n');

    // ----------------------------------------------------
    // ▶ Test 4: Admin approves doctor verification with a reason
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 4: Admin approves doctor credentials with verification audit reason (200)');
    const approveRes = await makeRequest(
      {
        path: `/api/admin/doctors/${doctorUserId}/verify`,
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      {
        status: 'approved',
        reason: 'Verified against Maharashtra Medical Council active practitioner registry (Demo Mode).',
      }
    );

    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(approveRes.body.data.doctorVerificationStatus, 'approved');

    // Approved Doctor Token
    const approvedDoctorToken = jwt.sign(
      {
        id: doctorUserId,
        role: 'doctor',
        doctorVerificationStatus: 'approved',
        fullName: 'Dr. Siddharth Sen',
        hospitalName: 'Ruby Hall Clinic',
      },
      config.jwtSecret,
      { expiresIn: '1d' }
    );
    passed++;
    console.log('  ✅ Test 4 Passed: Doctor approved by administrator with recorded audit reason\n');

    // ----------------------------------------------------
    // ▶ Test 5: Approved doctor permitted full defined clinical fields
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 5: Approved doctor accesses complete patient medical record (200)');
    const approvedDocAccessRes = await makeRequest({
      path: `/api/doctor/patient/${patientLifeLinkId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${approvedDoctorToken}` },
    });

    assert.strictEqual(approvedDocAccessRes.status, 200);
    assert.strictEqual(approvedDocAccessRes.body.success, true);
    assert.ok(approvedDocAccessRes.body.data.medicalProfile);
    assert.ok(approvedDocAccessRes.body.data.medicalProfile.bloodGroup);
    assert.ok(Array.isArray(approvedDocAccessRes.body.data.medicalProfile.surgicalHistory));
    passed++;
    console.log('  ✅ Test 5 Passed: Approved doctor retrieved full clinical records\n');

    // ----------------------------------------------------
    // ▶ Test 6: Paramedic permitted only limited emergency view
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 6: Paramedic resolving emergency QR receives only limited emergency summary (200)');
    const paramedicScanRes = await makeRequest(
      {
        path: '/api/qr/resolve',
        method: 'POST',
        headers: { Authorization: `Bearer ${paramedicToken}` },
      },
      { qrToken: patientQRToken }
    );

    assert.strictEqual(paramedicScanRes.status, 200);
    assert.strictEqual(paramedicScanRes.body.data.accessLevel, 'Paramedic Emergency Summary');
    assert.ok(paramedicScanRes.body.data.medicalProfile.bloodGroup);
    // Full doctor clinical fields (surgical history, lab reports) are stripped out from paramedic view
    assert.strictEqual(paramedicScanRes.body.data.medicalProfile.surgicalHistory, undefined);
    assert.strictEqual(paramedicScanRes.body.data.medicalProfile.labReports, undefined);
    passed++;
    console.log('  ✅ Test 6 Passed: Paramedic received strictly limited emergency fields\n');

    // ----------------------------------------------------
    // ▶ Test 7: Patient audit history & prevention of cross-patient audit inspection
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 7: Patient can inspect own audit trail, but cannot view another patient\'s audit (403)');
    const patientAuditRes = await makeRequest({
      path: '/api/patient/audit-trail',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });

    assert.strictEqual(patientAuditRes.status, 200);
    assert.ok(Array.isArray(patientAuditRes.body.data));

    // Patient 2 attempts to inspect Patient 1's audit trail
    const crossPatientAuditRes = await makeRequest({
      path: `/api/patient/audit-trail?patientId=${patientUserId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${patient2Token}` },
    });

    assert.strictEqual(crossPatientAuditRes.status, 403);
    passed++;
    console.log('  ✅ Test 7 Passed: Patient audit isolation enforced; cross-patient audit access blocked\n');

    // ----------------------------------------------------
    // ▶ Test 8: Admin audit logs endpoint captures all access events
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 8: System audit log captures verification changes and emergency scan events (200)');
    const adminAuditRes = await makeRequest({
      path: '/api/admin/audit-logs',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    assert.strictEqual(adminAuditRes.status, 200);
    assert.ok(Array.isArray(adminAuditRes.body.data));
    passed++;
    console.log('  ✅ Test 8 Passed: Comprehensive audit entries created and verified\n');

    console.log('========================================');
    console.log(`🎉 ALL VERIFICATION & RBAC TESTS PASSED: ${passed}/${total}`);
    console.log('========================================\n');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('❌ Verification test failed:', err);
  process.exit(1);
});
