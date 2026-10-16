/**
 * LifeLink Identity Verification Compliance & Safety Test Suite
 * Validates that demo verification operates honestly without official UIDAI claims or privilege escalation.
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/server.js';
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

const TEST_PORT = 5059;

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
  console.log('\n🧪 [LifeLink Identity Compliance Test] Starting Compliance & Demo Verification Suite...\n');

  await connectDB();
  const server = http.createServer(app);
  await new Promise((res) => server.listen(TEST_PORT, res));

  let passed = 0;
  let total = 0;

  try {
    // ----------------------------------------------------
    // ▶ Test 1: User starts with not_started status and isOfficialAadhaarVerified=false
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 1: New user registration initializes identityVerificationStatus to "not_started" with isOfficialAadhaarVerified=false');
    const registerRes = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Meera Deshmukh',
        mobileNumber: `+91 9955${Math.floor(100000 + Math.random() * 900000)}`,
        password: 'PatientPassword123!',
        dateOfBirth: '1999-03-15',
        gender: 'Female',
      }
    );

    assert.strictEqual(registerRes.status, 201);
    assert.strictEqual(registerRes.body.data.user.identityVerificationStatus, 'not_started');
    assert.strictEqual(registerRes.body.data.user.isOfficialAadhaarVerified, false);
    passed++;
    console.log('  ✅ Test 1 Passed: User starts strictly unverified without official Aadhaar claims\n');

    const patientToken = registerRes.body.data.token;
    const patientLifeLinkId = registerRes.body.data.user.lifeLinkId;

    // ----------------------------------------------------
    // ▶ Test 2: Demo identity verification sets demo_verified with disclaimer
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 2: Demo identity confirmation transitions to "demo_verified" with prominent UIDAI disclaimer');
    const verifyRes = await makeRequest({
      path: '/api/patient/demo-identity-verify',
      method: 'POST',
      headers: { Authorization: `Bearer ${patientToken}` },
    });

    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.body.data.identityVerificationStatus, 'demo_verified');
    assert.strictEqual(verifyRes.body.data.isOfficialAadhaarVerified, false);
    assert.ok(
      verifyRes.body.data.identityVerificationDisclaimer.toLowerCase().includes('demo') &&
      verifyRes.body.data.identityVerificationDisclaimer.toLowerCase().includes('uidai')
    );
    passed++;
    console.log('  ✅ Test 2 Passed: Demo verification status set with explicit non-UIDAI disclaimer\n');

    // ----------------------------------------------------
    // ▶ Test 3: Profile update cannot maliciously grant official Aadhaar verification
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 3: Profile updates cannot silently set isOfficialAadhaarVerified to true or inject fake Aadhaar details');
    const exploitAttemptRes = await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      {
        isOfficialAadhaarVerified: true,
        aadhaarNumber: '999911112222',
        isIdentityVerified: true,
      }
    );

    assert.strictEqual(exploitAttemptRes.status, 200);
    const getProfileRes = await makeRequest({
      path: '/api/patient/profile',
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });

    assert.strictEqual(getProfileRes.body.data.user.isOfficialAadhaarVerified, false);
    assert.strictEqual(getProfileRes.body.data.user.aadhaarNumber, undefined);
    passed++;
    console.log('  ✅ Test 3 Passed: Official Aadhaar verification flag cannot be spoofed via client payload\n');

    // ----------------------------------------------------
    // ▶ Test 4: Doctor completing demo identity verification does NOT grant clinical access
    // ----------------------------------------------------
    total++;
    console.log('▶ Test 4: Doctor completing demo identity verification remains pending in professional review (403)');
    const doctorRes = await makeRequest(
      { path: '/api/auth/register/doctor', method: 'POST' },
      {
        fullName: 'Dr. Arjun Verma',
        email: `dr.arjun.${Date.now()}@rubyhall.org`,
        mobileNumber: `+91 9966${Math.floor(100000 + Math.random() * 900000)}`,
        password: 'DoctorPassword123!',
        medicalRegistrationNumber: `MMC-2019-${Math.floor(100000 + Math.random() * 900000)}`,
        stateMedicalCouncil: 'Maharashtra Medical Council',
        specialization: 'Cardiology',
        hospitalName: 'Ruby Hall Clinic',
      }
    );
    const doctorToken = doctorRes.body.data.token;

    // Doctor runs demo identity verification
    const doctorIdVerifyRes = await makeRequest({
      path: '/api/patient/demo-identity-verify',
      method: 'POST',
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.strictEqual(doctorIdVerifyRes.status, 200);

    // Doctor attempts to access patient records
    const doctorAccessRes = await makeRequest({
      path: `/api/doctor/patient/${patientLifeLinkId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${doctorToken}` },
    });

    assert.strictEqual(doctorAccessRes.status, 403);
    passed++;
    console.log('  ✅ Test 4 Passed: Identity verification is strictly separated from professional doctor authorization\n');

    console.log('========================================');
    console.log(`🎉 ALL IDENTITY COMPLIANCE TESTS PASSED: ${passed}/${total}`);
    console.log('========================================\n');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('❌ Identity compliance test failed:', err);
  process.exit(1);
});
