/**
 * LifeLink Authentication & Role-Based Authorization Integration Test Suite
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import http from 'node:http';
import app from '../src/server.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

const TEST_PORT = 5056;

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

async function runAuthTests() {
  console.log('🧪 [LifeLink Auth Test] Starting Authentication & RBAC Test Suite...\n');
  let server = null;
  let passed = 0;
  let failed = 0;

  try {
    await connectDB();
    server = await new Promise((resolve) => {
      const s = app.listen(TEST_PORT, () => resolve(s));
    });

    const ts = Date.now();
    let patientToken = null;
    let doctorPendingToken = null;

    // Test 1: Forbidden Admin Registration Attempt (Requirement 7)
    console.log('▶ Test 1: POST /api/auth/register with role="admin" is forbidden (403)');
    const res1 = await makeRequest(
      { path: '/api/auth/register', method: 'POST' },
      {
        fullName: 'Attacker Admin',
        mobileNumber: `+91 99${String(ts).slice(-8)}`,
        password: 'password123',
        role: 'admin',
      }
    );
    assert.strictEqual(res1.status, 403, `Expected 403, got ${res1.status}`);
    assert.strictEqual(res1.body.success, false);
    assert.ok(res1.body.message.includes('forbidden'), 'Expected forbidden message');
    console.log('  ✅ Test 1 Passed: Admin self-registration successfully blocked\n');
    passed++;

    // Test 2: Successful Patient Registration (Requirement 1 & 8)
    console.log('▶ Test 2: POST /api/auth/register/patient registers a patient and issues JWT (201)');
    const res2 = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Test Patient One',
        mobileNumber: `+91 98${String(ts).slice(-8)}`,
        email: `patient.${ts}@lifelink.app`,
        password: 'SecurePassword123!',
      }
    );
    assert.strictEqual(res2.status, 201, `Expected 201, got ${res2.status}`);
    assert.strictEqual(res2.body.success, true);
    assert.ok(res2.body.data.token, 'Expected JWT token in response');
    assert.strictEqual(res2.body.data.user.role, 'patient');
    assert.strictEqual(res2.body.data.user.isIdentityVerified, false, 'Should not be identity-verified automatically');
    patientToken = res2.body.data.token;
    console.log('  ✅ Test 2 Passed: Patient registered with valid token & safe role\n');
    passed++;

    // Test 3: Doctor Registration with Pending Verification Status (Requirement 9)
    console.log('▶ Test 3: POST /api/auth/register/doctor registers doctor in pending status (201)');
    const res3 = await makeRequest(
      { path: '/api/auth/register/doctor', method: 'POST' },
      {
        fullName: 'Dr. Test Amit Deshmukh',
        email: `dr.amit.${ts}@hospital.org`,
        mobileNumber: `+91 97${String(ts).slice(-8)}`,
        medicalRegistrationNumber: `MCV-${ts}`,
        specialization: 'Emergency Medicine',
        hospitalName: 'City Care Hospital',
        password: 'DoctorPassword123!',
      }
    );
    assert.strictEqual(res3.status, 201, `Expected 201, got ${res3.status}`);
    assert.strictEqual(res3.body.data.user.role, 'doctor');
    assert.strictEqual(res3.body.data.user.doctorVerificationStatus, 'pending');
    doctorPendingToken = res3.body.data.token;
    console.log('  ✅ Test 3 Passed: Doctor starts with pending verification status\n');
    passed++;

    // Test 4: Missing Authentication Token on Protected Route (Requirement 4)
    console.log('▶ Test 4: GET /api/auth/me without token returns 401 Unauthorized');
    const res4 = await makeRequest({ path: '/api/auth/me' });
    assert.strictEqual(res4.status, 401, `Expected 401, got ${res4.status}`);
    assert.strictEqual(res4.body.success, false);
    console.log('  ✅ Test 4 Passed: Missing token rejected with 401\n');
    passed++;

    // Test 5: Invalid/Malformed Authentication Token (Requirement 4)
    console.log('▶ Test 5: GET /api/auth/me with invalid token returns 401 Unauthorized');
    const res5 = await makeRequest({
      path: '/api/auth/me',
      headers: { Authorization: 'Bearer invalid_fake_token_value' },
    });
    assert.strictEqual(res5.status, 401, `Expected 401, got ${res5.status}`);
    assert.strictEqual(res5.body.success, false);
    console.log('  ✅ Test 5 Passed: Invalid token rejected with 401\n');
    passed++;

    // Test 6: Valid Token Session Verification (Requirement 4)
    console.log('▶ Test 6: GET /api/auth/me with valid patient token returns session profile (200)');
    const res6 = await makeRequest({
      path: '/api/auth/me',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(res6.status, 200, `Expected 200, got ${res6.status}`);
    assert.strictEqual(res6.body.success, true);
    assert.strictEqual(res6.body.data.user.role, 'patient');
    console.log('  ✅ Test 6 Passed: Session verified successfully\n');
    passed++;

    // Test 7: Doctor in Pending Status Blocked from Accessing Patient Records (Requirement 9)
    console.log('▶ Test 7: GET /api/doctor/patient/:id with pending doctor token returns 403 Forbidden');
    const res7 = await makeRequest({
      path: '/api/doctor/patient/LK98765432',
      headers: { Authorization: `Bearer ${doctorPendingToken}` },
    });
    assert.strictEqual(res7.status, 403, `Expected 403, got ${res7.status}`);
    assert.strictEqual(res7.body.success, false);
    assert.ok(res7.body.message.includes('pending'), 'Expected pending status notice');
    console.log('  ✅ Test 7 Passed: Pending doctor blocked from accessing patient medical records\n');
    passed++;

    // Test 8: Patient Role Blocked from Accessing Admin Routes (Requirement 5)
    console.log('▶ Test 8: GET /api/admin/doctors/pending with patient token returns 403 Forbidden');
    const res8 = await makeRequest({
      path: '/api/admin/doctors/pending',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(res8.status, 403, `Expected 403, got ${res8.status}`);
    assert.strictEqual(res8.body.success, false);
    console.log('  ✅ Test 8 Passed: Role boundary enforced against unauthorized route\n');
    passed++;

    // Test 9: Patient Updating Own Medical Records (Requirement 10)
    console.log('▶ Test 9: PUT /api/patient/profile updates patient profile (200)');
    const res9 = await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      {
        bloodGroup: 'B+ Positive',
        allergies: ['Penicillin', 'Sulfa Drugs'],
      }
    );
    assert.strictEqual(res9.status, 200, `Expected 200, got ${res9.status}`);
    assert.strictEqual(res9.body.success, true);
    console.log('  ✅ Test 9 Passed: Patient successfully updated their own record\n');
    passed++;

    console.log(`========================================`);
    console.log(`🎉 ALL AUTH & RBAC TESTS PASSED: ${passed}/${passed + failed}`);
    console.log(`========================================\n`);
  } catch (err) {
    console.error(`❌ Test Failed:`, err.message);
    failed++;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runAuthTests();
