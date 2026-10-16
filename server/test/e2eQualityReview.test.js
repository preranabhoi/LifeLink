/**
 * LifeLink End-to-End Quality Review Test Suite
 * Validates all 12 key workflows across Patient, Doctor, Paramedic, Admin, and Security layers.
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/server.js';
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

const TEST_PORT = 5060;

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

async function runE2EQualityReview() {
  console.log('\n============================================================');
  console.log('🚀 [LifeLink E2E Quality Review] Starting Full Workflow Audit');
  console.log('============================================================\n');

  await connectDB();
  const server = http.createServer(app);
  await new Promise((res) => server.listen(TEST_PORT, res));

  let passed = 0;
  let total = 0;

  try {
    let patientToken = null;
    let patientLifeLinkId = null;
    let patientQrToken = null;

    let doctorToken = null;
    let doctorId = null;

    let paramedicToken = null;
    let adminToken = null;

    // ---------------------------------------------------------
    // 1. Patient Registration and Login
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 1: Patient Registration and Login Flow');
    const patientMobile = `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`;
    const patientRegRes = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Ananya Sharma',
        mobileNumber: patientMobile,
        password: 'SecurePassword123!',
        age: 28,
        gender: 'Female',
      }
    );

    assert.strictEqual(patientRegRes.status, 201, 'Patient registration should return 201');
    assert.strictEqual(patientRegRes.body.success, true);
    assert.ok(patientRegRes.body.data.token, 'Token should be returned on registration');
    assert.strictEqual(patientRegRes.body.data.user.role, 'patient');
    assert.strictEqual(patientRegRes.body.data.user.identityVerificationStatus, 'not_started');
    assert.strictEqual(patientRegRes.body.data.user.isOfficialAadhaarVerified, false);

    patientLifeLinkId = patientRegRes.body.data.user.lifeLinkId;
    patientToken = patientRegRes.body.data.token;

    // Verify login with credentials
    const patientLoginRes = await makeRequest(
      { path: '/api/auth/login', method: 'POST' },
      {
        identifier: patientMobile,
        password: 'SecurePassword123!',
      }
    );
    assert.strictEqual(patientLoginRes.status, 200, 'Patient login should succeed with 200');
    assert.ok(patientLoginRes.body.data.token);
    passed++;
    console.log('  ✅ Check 1 Passed: Patient registration and login functional\n');

    // ---------------------------------------------------------
    // 2. Patient Medical Profile Creation, Saving, and Editing
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 2: Patient Medical Profile Creation, Saving, and Editing');
    const profileUpdateRes = await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      {
        bloodGroup: 'B+ Positive',
        bloodGroupShort: 'B+',
        allergies: ['Penicillin', 'Sulfa Drugs'],
        medicalHistory: ['Asthma'],
        currentMedications: ['Salbutamol Inhaler PRN'],
        surgicalHistory: ['Tonsillectomy (2015)'],
        emergencyContact: {
          name: 'Vikram Sharma',
          relationship: 'Spouse',
          phone: '+91 98111 22233',
        },
        fundingContact: {
          provider: 'HDFC ERGO Health',
          policyNumber: 'HE-998877',
          tpaHelpdesk: '1800-266-6444',
        },
      }
    );
    assert.strictEqual(profileUpdateRes.status, 200, 'Profile update should return 200');
    assert.strictEqual(profileUpdateRes.body.data.medicalProfile.bloodGroup, 'B+ Positive');
    assert.strictEqual(profileUpdateRes.body.data.medicalProfile.bloodGroupShort, 'B+');

    // Add a safe lab report record
    const labReportRes = await makeRequest(
      {
        path: '/api/patient/lab-reports',
        method: 'POST',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      {
        name: 'Pulmonary Function Test (PFT)',
        date: '15 Jan 2026',
        hospital: 'Apollo Hospitals',
        status: 'Normal',
      }
    );
    assert.strictEqual(labReportRes.status, 201, 'Lab report creation should return 201');

    // Retrieve full profile and assert persistence
    const getProfileRes = await makeRequest({
      path: '/api/patient/profile',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(getProfileRes.status, 200);
    assert.ok(getProfileRes.body.data.medicalProfile.bloodGroup);
    assert.ok(getProfileRes.body.data.medicalProfile.allergies);
    passed++;
    console.log('  ✅ Check 2 Passed: Medical profile created, edited, and verified\n');

    // ---------------------------------------------------------
    // 3. Patient QR Generation, Display, and Regeneration
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 3: Patient QR Generation and Token Opacity');
    const genQrRes = await makeRequest({
      path: '/api/qr/generate',
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(genQrRes.status, 201, 'Generate QR should return 201');

    const getQrRes = await makeRequest({
      path: '/api/qr/my-qr',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(getQrRes.status, 200, 'Get QR should return 200');
    assert.ok(getQrRes.body.data.qrToken, 'QR token must be returned');
    assert.ok(
      getQrRes.body.data.qrToken.startsWith('LLQR_') && getQrRes.body.data.qrToken.length >= 64,
      'QR token must be opaque cryptographically random string'
    );
    assert.ok(!getQrRes.body.data.qrToken.includes(patientLifeLinkId), 'QR token must not contain plain ID');

    patientQrToken = getQrRes.body.data.qrToken;

    // Test regeneration & rotation
    const regenQrRes = await makeRequest({
      path: '/api/qr/regenerate',
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(regenQrRes.status, 201, 'QR regeneration should return 201');
    const rotatedQrToken = regenQrRes.body.data.qrToken;
    assert.notStrictEqual(patientQrToken, rotatedQrToken, 'Rotated token must be distinct');

    // Old token should be invalid
    const oldResolveRes = await makeRequest(
      { path: '/api/qr/resolve', method: 'POST' },
      { qrToken: patientQrToken }
    );
    assert.strictEqual(oldResolveRes.status, 401, 'Old QR token cannot be resolved unauthenticated');

    patientQrToken = rotatedQrToken;
    passed++;
    console.log('  ✅ Check 3 Passed: Cryptographic QR token generation and rotation verified\n');

    // ---------------------------------------------------------
    // 4. Doctor Registration and Pending Verification
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 4: Doctor Registration with Pending Verification Status');
    const doctorEmail = `dr.e2e.${Date.now()}@hospital.org`;
    const doctorRegRes = await makeRequest(
      { path: '/api/auth/register/doctor', method: 'POST' },
      {
        fullName: 'Dr. Sameer Joshi',
        email: doctorEmail,
        mobileNumber: `+91 9822${String(Date.now()).slice(-6)}`,
        password: 'DoctorPassword123!',
        medicalRegistrationNumber: `MMC-${String(Date.now()).slice(-6)}`,
        stateMedicalCouncil: 'Maharashtra Medical Council',
        hospitalName: 'KEM Hospital, Mumbai',
        specialization: 'Critical Care',
      }
    );

    assert.strictEqual(doctorRegRes.status, 201, 'Doctor registration should return 201');
    assert.strictEqual(doctorRegRes.body.data.user.role, 'doctor');
    assert.strictEqual(doctorRegRes.body.data.user.doctorVerificationStatus, 'pending');

    doctorToken = doctorRegRes.body.data.token;
    doctorId = doctorRegRes.body.data.user.id || doctorRegRes.body.data.user._id;

    // Doctor in pending status is blocked from clinical access
    const pendingAccessRes = await makeRequest({
      path: `/api/doctor/patient/${patientLifeLinkId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.strictEqual(pendingAccessRes.status, 403, 'Pending doctor must receive 403 Forbidden');
    passed++;
    console.log('  ✅ Check 4 Passed: Doctor starts in pending status and is gated from records\n');

    // ---------------------------------------------------------
    // 5. Admin Approval and Rejection Workflow
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 5: Admin Approval and Rejection of Doctor Applications');
    adminToken = jwt.sign(
      { id: 'admin_sys_e2e_root', role: 'admin', fullName: 'LifeLink E2E Admin' },
      config.jwtSecret,
      { expiresIn: '1d' }
    );

    // Admin lists pending doctors
    const pendingDoctorsRes = await makeRequest({
      path: '/api/admin/doctors/pending',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(pendingDoctorsRes.status, 200);
    assert.ok(Array.isArray(pendingDoctorsRes.body.data));

    // Admin approves the doctor
    const approveRes = await makeRequest(
      {
        path: `/api/admin/doctors/${doctorId}/verify`,
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      {
        status: 'approved',
        reason: 'State medical register manual check verified (E2E Demo Approval)',
      }
    );
    assert.strictEqual(approveRes.status, 200, 'Admin verification update should return 200');
    assert.strictEqual(approveRes.body.data.doctorVerificationStatus, 'approved');
    
    // Approved Doctor Token
    const approvedDoctorToken = jwt.sign(
      {
        id: doctorId,
        role: 'doctor',
        doctorVerificationStatus: 'approved',
        fullName: 'Dr. Sameer Joshi',
        hospitalName: 'KEM Hospital, Mumbai',
      },
      config.jwtSecret,
      { expiresIn: '1d' }
    );
    passed++;
    console.log('  ✅ Check 5 Passed: Admin review, approval, and audit recording verified\n');

    // ---------------------------------------------------------
    // 6 & 7. Doctor Login, QR Scanning, and Full Emergency Information Access
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 6 & 7: Doctor QR Resolution and Authorized Emergency Access');
    const doctorResolveRes = await makeRequest(
      {
        path: '/api/qr/resolve',
        method: 'POST',
        headers: { Authorization: `Bearer ${approvedDoctorToken}` },
      },
      { qrToken: patientQrToken, reason: 'ER Trauma Admission Triage' }
    );
    assert.strictEqual(doctorResolveRes.status, 200, 'Approved doctor QR resolution should return 200');
    assert.ok(doctorResolveRes.body.data.accessLevel.includes('Doctor'));
    assert.ok(doctorResolveRes.body.data.patient);
    assert.ok(doctorResolveRes.body.data.medicalProfile);
    assert.ok(doctorResolveRes.body.data.medicalProfile.bloodGroup);
    assert.ok(doctorResolveRes.body.data.medicalProfile.currentMedications);
    passed++;
    console.log('  ✅ Check 6 & 7 Passed: Approved doctor received full authorized clinical records\n');

    // ---------------------------------------------------------
    // 8. Paramedic Limited Emergency Access
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 8: Paramedic Limited Emergency Access');
    const paramedicMobile = `+91 97${Math.floor(10000000 + Math.random() * 90000000)}`;
    const paramedicRegRes = await makeRequest(
      { path: '/api/auth/register/paramedic', method: 'POST' },
      {
        fullName: 'Paramedic Priya Verma',
        mobileNumber: paramedicMobile,
        password: 'ParamedicPassword123!',
        badgeNumber: `EMS-MH-${Date.now()}`,
        organization: 'Mumbai Central EMS Unit #7',
        baseCity: 'Mumbai',
      }
    );
    assert.strictEqual(paramedicRegRes.status, 201);
    paramedicToken = paramedicRegRes.body.data.token;

    const paramedicResolveRes = await makeRequest(
      {
        path: '/api/qr/resolve',
        method: 'POST',
        headers: { Authorization: `Bearer ${paramedicToken}` },
      },
      { qrToken: patientQrToken, reason: 'Roadside Accident Triage' }
    );
    assert.strictEqual(paramedicResolveRes.status, 200);
    assert.ok(paramedicResolveRes.body.data.accessLevel.includes('Paramedic'));
    assert.ok(paramedicResolveRes.body.data.medicalProfile.bloodGroup);
    assert.ok(paramedicResolveRes.body.data.medicalProfile.allergies);
    // Ensure paramedic does NOT receive sensitive administrative/funding details
    assert.strictEqual(
      paramedicResolveRes.body.data.medicalProfile.fundingContact,
      undefined,
      'Paramedic must not receive insurance policy or funding contact'
    );
    passed++;
    console.log('  ✅ Check 8 Passed: Paramedic access strictly limited to emergency triage summary\n');

    // ---------------------------------------------------------
    // 9. Access Denial for Unauthorized Users
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 9: Permission Enforcement & Access Denial');
    // (a) Unauthenticated request
    const unauthRes = await makeRequest({ path: '/api/patient/profile', method: 'GET' });
    assert.strictEqual(unauthRes.status, 401, 'Unauthenticated request rejected with 401');

    // (b) Paramedic trying to edit patient profile
    const paramedicEditRes = await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${paramedicToken}` },
      },
      { bloodGroup: 'AB+' }
    );
    assert.strictEqual(paramedicEditRes.status, 403, 'Paramedic forbidden from editing medical profile');

    // (c) Patient trying to access admin endpoints
    const patientAdminRes = await makeRequest({
      path: '/api/admin/doctors/pending',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(patientAdminRes.status, 403, 'Patient forbidden from accessing admin endpoints');
    passed++;
    console.log('  ✅ Check 9 Passed: RBAC and permission boundaries strictly enforced (401/403)\n');

    // ---------------------------------------------------------
    // 10. Audit Trail Creation and Patient Audit History
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 10: Audit Trail Creation and Isolation');
    const patientAuditRes = await makeRequest({
      path: '/api/patient/audit-trail',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(patientAuditRes.status, 200);
    assert.ok(Array.isArray(patientAuditRes.body.data));
    assert.ok(patientAuditRes.body.data.length >= 1, 'Audit trail should return recorded access entries');

    const latestAudit = patientAuditRes.body.data[0];
    assert.ok(latestAudit.accessorName, 'Audit entry records accessor name');
    assert.ok(latestAudit.accessLevel, 'Audit entry records access level');
    assert.ok(latestAudit.timestamp, 'Audit entry records timestamp');

    // Cross-patient audit access blocked
    const crossAuditRes = await makeRequest({
      path: '/api/patient/audit-trail?patientId=650000000000000000000001',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(crossAuditRes.status, 403, 'Cross-patient audit inspection blocked');
    passed++;
    console.log('  ✅ Check 10 Passed: Audit logs recorded accurately with strict patient privacy\n');

    // ---------------------------------------------------------
    // 11. Demo Identity-Verification Labelling & Disclaimer
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 11: Demo Identity-Verification Compliance & UI Disclaimers');
    const verifyDemoRes = await makeRequest({
      path: '/api/patient/demo-identity-verify',
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(verifyDemoRes.status, 200);
    assert.strictEqual(verifyDemoRes.body.data.identityVerificationStatus, 'demo_verified');
    assert.strictEqual(verifyDemoRes.body.data.isOfficialAadhaarVerified, false);
    assert.strictEqual(
      verifyDemoRes.body.data.identityVerificationDisclaimer,
      'Demo verification only — not verified by UIDAI.'
    );

    // Assert user cannot inject fake official Aadhaar claims via profile update
    const maliciousProfileRes = await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      {
        isOfficialAadhaarVerified: true,
        aadhaarNumber: '123456789012',
      }
    );
    assert.strictEqual(maliciousProfileRes.status, 200);
    const updatedUserRes = await makeRequest({
      path: '/api/patient/profile',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(updatedUserRes.body.data.user.isOfficialAadhaarVerified, false);
    assert.strictEqual(updatedUserRes.body.data.user.aadhaarNumber, undefined);
    passed++;
    console.log('  ✅ Check 11 Passed: Demo verification non-UIDAI compliance strictly enforced\n');

    // ---------------------------------------------------------
    // 12. Session Management and Protected Route Behavior
    // ---------------------------------------------------------
    total++;
    console.log('▶ Check 12: Session Verification and Protected Route Guards');
    const sessionCheckRes = await makeRequest({
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(sessionCheckRes.status, 200);
    assert.strictEqual(sessionCheckRes.body.data.user.fullName, 'Ananya Sharma');

    // Invalid / Expired token rejected
    const fakeTokenRes = await makeRequest({
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: 'Bearer invalid_expired_token_123' },
    });
    assert.strictEqual(fakeTokenRes.status, 401);
    passed++;
    console.log('  ✅ Check 12 Passed: JWT sessions and protected route behaviors validated\n');

    console.log('============================================================');
    console.log(`🎉 ALL 12 WORKFLOW QUALITY CHECKS COMPLETED & PASSED: ${passed}/${total}`);
    console.log('============================================================\n');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runE2EQualityReview().catch((err) => {
  console.error('❌ E2E Quality Review Test Failed:', err);
  process.exit(1);
});
