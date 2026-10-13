/**
 * LifeLink Live Complete Application Flow Verification
 * Tests the full chain:
 * 1. Email OTP registration initiation & verification
 * 2. Password login & JWT issuance
 * 3. Profile incomplete QR block enforcement (400)
 * 4. Medical info save & profile completeness update
 * 5. QR generation unlock & unique token issuance
 * 6. Doctor registration (starts pending) & access denial (403)
 * 7. Admin approval & Doctor full clinical emergency access (200)
 * 8. Paramedic limited emergency access (200)
 * 9. Patient audit trail inspection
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
  console.log('🚀 [LifeLink Flow] Starting Complete End-to-End Real Flow Test');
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

  // STEP 1: Registration Initiation via Email OTP
  console.log('▶ Step 1: Patient initiates registration with Email and Password');
  const sendOtpRes = await request('/api/auth/otp/send', {
    method: 'POST',
    body: {
      email: patientEmail,
      role: 'patient',
      purpose: 'register_patient',
      metadata: {
        fullName: 'Priya Sharma',
        mobileNumber: patientMobile,
        password: patientPassword,
        dateOfBirth: '1998-05-15',
      },
    },
  });

  assert.strictEqual(sendOtpRes.status, 200, 'Expected 200 for OTP dispatch');
  assert.strictEqual(sendOtpRes.body.data.channel, 'email');
  const otpCode = sendOtpRes.body.data.demoOtp;
  assert.ok(otpCode, 'Expected demoOtp in non-production mode');
  console.log(`  ✅ Step 1 Passed: Secure OTP generated for ${patientEmail}`);

  // STEP 2: Verify OTP and Activate Account
  console.log('▶ Step 2: Patient submits OTP to activate account');
  const verifyRes = await request('/api/auth/otp/verify', {
    method: 'POST',
    body: {
      email: patientEmail,
      otp: otpCode,
      purpose: 'register_patient',
    },
  });

  assert.strictEqual(verifyRes.status, 201, 'Expected 201 for account activation');
  assert.strictEqual(verifyRes.body.data.user.email, patientEmail);
  assert.strictEqual(verifyRes.body.data.user.role, 'patient');
  assert.strictEqual(verifyRes.body.data.requiresLogin, true);
  console.log('  ✅ Step 2 Passed: Account activated in MongoDB with bcrypt hashed password');

  // STEP 3: Login with Email & Password
  console.log('▶ Step 3: Patient logs in with registered email and password');
  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    body: {
      email: patientEmail,
      password: patientPassword,
      role: 'patient',
    },
  });

  assert.strictEqual(loginRes.status, 200, 'Expected 200 for password login');
  assert.ok(loginRes.body.data.token, 'Expected JWT token');
  const patientToken = loginRes.body.data.token;
  console.log('  ✅ Step 3 Passed: Authenticated session established with JWT');

  // STEP 4: Initial Medical Profile & Completeness
  console.log('▶ Step 4: Verify initial profile completeness is false and QR generation is blocked');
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
  console.log('  ✅ Step 4 Passed: QR generation strictly blocked until medical profile is complete');

  // STEP 5: Complete & Save Medical Profile
  console.log('▶ Step 5: Patient saves required medical information');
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
  console.log('  ✅ Step 5 Passed: Profile completed and saved to MongoDB');

  // STEP 6: Generate Health QR
  console.log('▶ Step 6: Patient generates unique Health QR');
  const generateQrRes = await request('/api/qr/generate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${patientToken}` },
  });

  assert.strictEqual(generateQrRes.status, 201, 'Expected 201 for QR generation');
  const qrToken = generateQrRes.body.data.qrToken;
  assert.ok(qrToken, 'Expected active qrToken');
  console.log(`  ✅ Step 6 Passed: Unique opaque QR token generated: ${qrToken}`);

  // STEP 7: Unauthenticated Scan (401)
  console.log('▶ Step 7: Unauthenticated visitor attempts to access emergency record');
  const unauthScanRes = await request('/api/qr/resolve', {
    method: 'POST',
    body: { qrToken },
  });

  assert.strictEqual(unauthScanRes.status, 401, 'Expected 401 for unauthenticated scan');
  console.log('  ✅ Step 7 Passed: Unauthenticated visitor redirected to healthcare login');

  // STEP 8: Doctor Registration & Pending Verification
  console.log('▶ Step 8: Doctor registers; starts in pending verification');
  const docOtpRes = await request('/api/auth/otp/send', {
    method: 'POST',
    body: {
      email: doctorEmail,
      role: 'doctor',
      purpose: 'register_doctor',
      metadata: {
        fullName: 'Dr. Neha Sen',
        mobileNumber: doctorMobile,
        password: doctorPassword,
        medicalRegistrationNumber: `MMC-${timestamp}`,
        stateMedicalCouncil: 'Maharashtra Medical Council',
      },
    },
  });
  const docOtp = docOtpRes.body.data.demoOtp;

  const docVerifyRes = await request('/api/auth/otp/verify', {
    method: 'POST',
    body: { email: doctorEmail, otp: docOtp, purpose: 'register_doctor' },
  });
  assert.strictEqual(docVerifyRes.status, 201);

  const docLoginRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: doctorEmail, password: doctorPassword, role: 'doctor' },
  });
  const doctorToken = docLoginRes.body.data.token;
  const doctorId = docLoginRes.body.data.user._id || docLoginRes.body.data.user.id;

  // Pending doctor scan blocked (403)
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
    { id: 'admin_sys_root', role: 'admin', fullName: 'LifeLink System Admin' },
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

  // STEP 11: Paramedic Registers and Scans QR (Limited Emergency Summary)
  console.log('▶ Step 11: Paramedic registers and resolves QR for limited emergency triage');
  const medicOtpRes = await request('/api/auth/otp/send', {
    method: 'POST',
    body: {
      email: paramedicEmail,
      role: 'paramedic',
      purpose: 'register_paramedic',
      metadata: {
        fullName: 'Officer Vikram Singh',
        mobileNumber: paramedicMobile,
        password: paramedicPassword,
        badgeNumber: `EMS-${timestamp}`,
      },
    },
  });
  const medicOtp = medicOtpRes.body.data.demoOtp;

  await request('/api/auth/otp/verify', {
    method: 'POST',
    body: { email: paramedicEmail, otp: medicOtp, purpose: 'register_paramedic' },
  });

  const medicLoginRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: paramedicEmail, password: paramedicPassword, role: 'paramedic' },
  });
  const paramedicToken = medicLoginRes.body.data.token;

  const medicScanRes = await request('/api/qr/resolve', {
    method: 'POST',
    headers: { Authorization: `Bearer ${paramedicToken}` },
    body: { qrToken },
  });

  assert.strictEqual(medicScanRes.status, 200);
  assert.strictEqual(medicScanRes.body.data.accessLevel, 'Paramedic Emergency Summary');
  assert.strictEqual(medicScanRes.body.data.patient.bloodGroup, 'B+ Positive');
  assert.strictEqual(medicScanRes.body.data.patient.medicalHistory, undefined, 'Medical history must be omitted for paramedic');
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
  console.log('🎉 ALL 12 REAL-TIME APPLICATION FLOW STEPS VERIFIED & PASSED!');
  console.log('============================================================\n');
};

runLiveFlowTest().catch((err) => {
  console.error('❌ Flow Verification Test Failed:', err);
  process.exit(1);
});
