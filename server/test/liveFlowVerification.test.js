/**
 * LifeLink Live Complete Application Flow Verification (Direct Email-Password Auth)
 * Tests the full chain:
 * 1. Direct Patient registration via email & password (no OTP)
 * 2. Password login & JWT issuance
 * 3. Profile incomplete QR block enforcement (400)
 * 4. Medical info save & profile completeness update (200)
 * 5. QR generation unlock & unique opaque token issuance (201)
 * 6. Unauthenticated visitor emergency scan rejected (401)
 * 7. Direct Doctor registration (starts pending review)
 * 8. Pending doctor emergency record access safely blocked (403)
 * 9. Administrator approves doctor credentials (200)
 * 10. Approved Doctor resolves QR to view full clinical details (200)
 * 11. Direct Paramedic registration & limited emergency summary access (200)
 * 12. Patient inspects real-time access audit trail
 */

import assert from 'node:assert';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('server', '.env') });
import { config } from '../src/config/env.js';

const BASE_URL = 'http://localhost:5000';

const request = (path, options = {}) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqOptions = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    };

    const req = http.request(url, reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let body;
        try {
          body = JSON.parse(data);
        } catch (e) {
          body = data;
        }
        resolve({ status: res.statusCode, body });
      });
    });

    req.on('error', reject);
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
};

const runLiveFlowTest = async () => {
  console.log('\n============================================================');
  console.log('🚀 [LifeLink Flow] Starting Complete Direct-Auth Live Flow Test');
  console.log('============================================================\n');

  const timestamp = Date.now();
  const patientEmail = `patient.${timestamp}@lifelink.test`;
  const patientPassword = 'SecurePassword123!';
  const patientMobile = `+9198${String(timestamp).slice(-8)}`;
  const doctorEmail = `dr.neha.${timestamp}@lifelink.test`;
  const doctorPassword = 'DoctorPassword123!';
  const doctorMobile = `+9197${String(timestamp).slice(-8)}`;
  const paramedicEmail = `paramedic.${timestamp}@lifelink.test`;
  const paramedicPassword = 'MedicPassword123!';
  const paramedicMobile = `+9196${String(timestamp).slice(-8)}`;

  // STEP 1: Direct Patient Registration (No OTP)
  console.log('▶ Step 1: Patient registers directly with Email and Password');
  const registerPatientRes = await request('/api/auth/register/patient', {
    method: 'POST',
    body: {
      fullName: 'Priya Sharma',
      email: patientEmail,
      mobileNumber: patientMobile,
      password: patientPassword,
      dateOfBirth: '1998-05-15',
    },
  });

  assert.strictEqual(registerPatientRes.status, 201, 'Expected 201 for patient registration');
  assert.strictEqual(registerPatientRes.body.data.user.email, patientEmail);
  assert.strictEqual(registerPatientRes.body.data.user.role, 'patient');
  assert.ok(registerPatientRes.body.data.token, 'Expected JWT session token');
  console.log(`  ✅ Step 1 Passed: Account created directly for ${patientEmail} without OTP`);

  // STEP 2: Password Login
  console.log('▶ Step 2: Patient logs in with registered email and password');
  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    body: {
      email: patientEmail,
      password: patientPassword,
    },
  });

  assert.strictEqual(loginRes.status, 200, 'Expected 200 for password login');
  assert.ok(loginRes.body.data.token, 'Expected JWT token');
  const patientToken = loginRes.body.data.token;
  console.log('  ✅ Step 2 Passed: Authenticated session established with JWT');

  // STEP 3: Initial Medical Profile & Completeness
  console.log('▶ Step 3: Verify initial profile completeness is false and QR generation is blocked');
  const profileRes = await request('/api/patient/profile', {
    headers: { Authorization: `Bearer ${patientToken}` },
  });

  assert.strictEqual(profileRes.status, 200);
  assert.strictEqual(profileRes.body.data.isProfileComplete, false);
  console.log(`  Missing fields: ${profileRes.body.data.missingFields.join(', ')}`);

  // Verify QR generation is blocked (400)
  const blockedQrRes = await request('/api/qr/generate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${patientToken}` },
  });

  assert.strictEqual(blockedQrRes.status, 400, 'Expected 400 when profile is incomplete');
  console.log('  ✅ Step 3 Passed: QR generation strictly blocked until medical profile is complete');

  // STEP 4: Complete & Save Medical Profile
  console.log('▶ Step 4: Patient saves required medical information');
  const saveProfileRes = await request('/api/patient/profile', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${patientToken}` },
    body: {
      fullName: 'Priya Sharma',
      bloodGroup: 'B+ Positive',
      bloodGroupShort: 'B+',
      allergies: ['Penicillin'],
      medicalHistory: ['Asthma'],
      majorConditions: ['Asthma'],
      currentMedications: ['Ventolin Inhaler 100mcg'],
      emergencyContact: {
        name: 'Rahul Sharma',
        relationship: 'Brother',
        phone: '+91 98111 22334',
      },
    },
  });

  assert.strictEqual(saveProfileRes.status, 200, 'Expected 200 for profile update');
  assert.strictEqual(saveProfileRes.body.data.isProfileComplete, true);
  console.log('  ✅ Step 4 Passed: Profile completed and saved to MongoDB');

  // STEP 5: Generate Health QR
  console.log('▶ Step 5: Patient generates unique Health QR');
  const generateQrRes = await request('/api/qr/generate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${patientToken}` },
  });

  assert.strictEqual(generateQrRes.status, 201, 'Expected 201 for QR generation');
  const qrToken = generateQrRes.body.data.qrToken;
  assert.ok(qrToken, 'Expected active qrToken');
  console.log(`  ✅ Step 5 Passed: Unique opaque QR token generated: ${qrToken}`);

  // STEP 6: Unauthenticated Scan (401)
  console.log('▶ Step 6: Unauthenticated visitor attempts to access emergency record');
  const unauthScanRes = await request('/api/qr/resolve', {
    method: 'POST',
    body: { qrToken },
  });

  assert.strictEqual(unauthScanRes.status, 401, 'Expected 401 for unauthenticated scan');
  console.log('  ✅ Step 6 Passed: Unauthenticated visitor redirected to healthcare login');

  // STEP 7: Direct Doctor Registration (Starts in Pending Review)
  console.log('▶ Step 7: Doctor registers directly; starts in pending verification');
  const docRegRes = await request('/api/auth/register/doctor', {
    method: 'POST',
    body: {
      fullName: 'Dr. Neha Sen',
      email: doctorEmail,
      mobileNumber: doctorMobile,
      password: doctorPassword,
      medicalRegistrationNumber: `MMC-${timestamp}`,
      stateMedicalCouncil: 'Maharashtra Medical Council',
      specialization: 'Emergency Medicine',
      hospitalName: 'Ruby Hall Clinic',
    },
  });

  assert.strictEqual(docRegRes.status, 201, 'Expected 201 for doctor registration');
  assert.strictEqual(docRegRes.body.data.user.doctorVerificationStatus, 'pending');
  const doctorToken = docRegRes.body.data.token;
  const doctorId = docRegRes.body.data.user._id || docRegRes.body.data.user.id;
  console.log('  ✅ Step 7 Passed: Doctor registered directly without OTP; status=pending');

  // STEP 8: Pending Doctor Access Blocked (403)
  console.log('▶ Step 8: Pending doctor is blocked from resolving patient QR');
  const pendingScanRes = await request('/api/qr/resolve', {
    method: 'POST',
    headers: { Authorization: `Bearer ${doctorToken}` },
    body: { qrToken },
  });
  assert.strictEqual(pendingScanRes.status, 403, 'Expected 403 for pending doctor');
  console.log('  ✅ Step 8 Passed: Pending doctor safely blocked from patient records');

  // STEP 9: Admin Approves Doctor Credentials
  console.log('▶ Step 9: Administrator approves doctor credentials');
  const adminToken = jwt.sign(
    { id: '650000000000000000000099', role: 'admin', fullName: 'LifeLink System Admin' },
    config.jwtSecret,
    { expiresIn: '1d' }
  );

  const approveRes = await request(`/api/admin/doctors/${doctorId}/verify`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { status: 'approved', reason: 'Medical council registration verified.' },
  });
  assert.strictEqual(approveRes.status, 200);
  console.log('  ✅ Step 9 Passed: Doctor approved by administrator');

  // STEP 10: Approved Doctor Scans Patient QR (Full Clinical Access)
  console.log('▶ Step 10: Approved Doctor resolves QR to view full medical information');
  const doctorScanRes = await request('/api/qr/resolve', {
    method: 'POST',
    headers: { Authorization: `Bearer ${doctorToken}` },
    body: { qrToken },
  });

  assert.strictEqual(doctorScanRes.status, 200, 'Expected 200 for approved doctor scan');
  assert.strictEqual(doctorScanRes.body.data.accessLevel, 'Full Doctor Access');
  assert.strictEqual(doctorScanRes.body.data.patient.fullName, 'Priya Sharma');
  assert.strictEqual(doctorScanRes.body.data.patient.bloodGroup, 'B+ Positive');
  assert.deepStrictEqual(doctorScanRes.body.data.patient.allergies, ['Penicillin']);
  console.log('  ✅ Step 10 Passed: Full clinical record displayed to verified doctor');

  // STEP 11: Paramedic Registers Directly & Scans QR (Limited Emergency Summary)
  console.log('▶ Step 11: Paramedic registers directly and resolves QR for limited emergency triage');
  const medicRegRes = await request('/api/auth/register/paramedic', {
    method: 'POST',
    body: {
      fullName: 'Officer Vikram Singh',
      email: paramedicEmail,
      mobileNumber: paramedicMobile,
      password: paramedicPassword,
      badgeNumber: `EMS-${timestamp}`,
      paramedicOrganization: '108 Ambulance Response',
    },
  });

  assert.strictEqual(medicRegRes.status, 201, 'Expected 201 for paramedic registration');
  const paramedicToken = medicRegRes.body.data.token;

  const medicScanRes = await request('/api/qr/resolve', {
    method: 'POST',
    headers: { Authorization: `Bearer ${paramedicToken}` },
    body: { qrToken },
  });

  assert.strictEqual(medicScanRes.status, 200);
  assert.strictEqual(medicScanRes.body.data.accessLevel, 'Paramedic Emergency Summary');
  assert.strictEqual(medicScanRes.body.data.patient.bloodGroup, 'B+ Positive');
  assert.strictEqual(medicScanRes.body.data.patient.medicalHistory, undefined, 'Medical history omitted for paramedic');
  console.log('  ✅ Step 11 Passed: Paramedic received strictly limited emergency summary');

  // STEP 12: Patient Inspects Audit Trail
  console.log('▶ Step 12: Patient inspects audit trail showing accesses by Doctor & Paramedic');
  const auditRes = await request('/api/patient/audit-trail', {
    headers: { Authorization: `Bearer ${patientToken}` },
  });

  assert.strictEqual(auditRes.status, 200);
  const auditList = Array.isArray(auditRes.body.data) ? auditRes.body.data : (auditRes.body.data?.auditTrail || []);
  assert.ok(auditList.length >= 2, 'Expected at least 2 audit entries');
  console.log(`  Audit entries logged: ${auditList.length}`);
  console.log('  ✅ Step 12 Passed: Emergency accesses accurately logged in patient audit trail');

  console.log('\n============================================================');
  console.log('🎉 ALL 12 DIRECT-AUTH REAL-TIME FLOW STEPS VERIFIED & PASSED!');
  console.log('============================================================\n');
};

runLiveFlowTest().catch((err) => {
  console.error('❌ Flow Verification Test Failed:', err);
  process.exit(1);
});
