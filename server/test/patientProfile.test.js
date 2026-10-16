/**
 * LifeLink Patient Medical Profile Management Integration Test Suite
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import http from 'node:http';
import app from '../src/server.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

const TEST_PORT = 5057;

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

async function runPatientProfileTests() {
  console.log('🧪 [LifeLink Profile Test] Starting Medical Profile Integration Tests...\n');
  let server = null;
  let passed = 0;
  let failed = 0;

  try {
    await connectDB();
    server = await new Promise((resolve) => {
      const s = app.listen(TEST_PORT, () => resolve(s));
    });

    const ts = Date.now();
    // 1. Register a test patient
    const regRes = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Test Patient Alpha',
        mobileNumber: `+91 98${String(ts).slice(-8)}`,
        password: 'Password123!',
      }
    );
    assert.strictEqual(regRes.status, 201);
    const patientToken = regRes.body.data.token;

    // Register a test paramedic for unauthorized edit test
    const paramRes = await makeRequest(
      { path: '/api/auth/register/paramedic', method: 'POST' },
      {
        fullName: 'Paramedic Test Rohit',
        mobileNumber: `+91 97${String(ts).slice(-8)}`,
        badgeNumber: `EMS-${ts}`,
        password: 'Password123!',
      }
    );
    const paramedicToken = paramRes.body.data.token;

    // Test 1: GET /api/patient/profile with valid token
    console.log('▶ Test 1: GET /api/patient/profile retrieves patient demographic & medical records (200)');
    const res1 = await makeRequest({
      path: '/api/patient/profile',
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.strictEqual(res1.status, 200, `Expected 200, got ${res1.status}`);
    assert.strictEqual(res1.body.success, true);
    assert.ok(res1.body.data.user, 'Expected user object');
    assert.ok(res1.body.data.medicalProfile, 'Expected medicalProfile object');
    console.log('  ✅ Test 1 Passed: Patient profile successfully retrieved\n');
    passed++;

    // Test 2: PUT /api/patient/profile saves and updates clinical records
    console.log('▶ Test 2: PUT /api/patient/profile saves blood group, allergies, medications, and contacts (200)');
    const updatePayload = {
      fullName: 'Test Patient Updated',
      bloodGroup: 'B+ Positive',
      allergies: ['Penicillin', 'Sulfa Drugs'],
      medicalHistory: ['Asthma', 'Hypothyroidism'],
      currentMedications: ['Thyronorm 50mcg (Daily)', 'Ventolin Inhaler'],
      surgicalHistory: ['Appendectomy (2018)'],
      emergencyContact: {
        name: 'Alpha Emergency Contact',
        relationship: 'Parents',
        phone: '+91 98765 43210',
      },
      fundingContact: {
        provider: 'Star Health & Allied Insurance',
        policyNumber: 'SH-8849204-EXP26',
        tpaHelpdesk: '1800-425-2255',
      },
    };

    const res2 = await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      updatePayload
    );
    assert.strictEqual(res2.status, 200, `Expected 200, got ${res2.status}`);
    assert.strictEqual(res2.body.success, true);
    assert.strictEqual(res2.body.data.medicalProfile.bloodGroup, 'B+ Positive');
    assert.strictEqual(res2.body.data.medicalProfile.bloodGroupShort, 'B+');
    assert.deepStrictEqual(res2.body.data.medicalProfile.allergies, ['Penicillin', 'Sulfa Drugs']);
    console.log('  ✅ Test 2 Passed: Medical profile successfully saved and persisted\n');
    passed++;

    // Test 3: POST /api/patient/lab-reports adds structured placeholder report
    console.log('▶ Test 3: POST /api/patient/lab-reports adds a safe diagnostic report record (201)');
    const res3 = await makeRequest(
      {
        path: '/api/patient/lab-reports',
        method: 'POST',
        headers: { Authorization: `Bearer ${patientToken}` },
      },
      {
        name: 'Complete Blood Count (CBC)',
        hospital: 'Metro Diagnostic Center',
        status: 'Normal',
      }
    );
    assert.strictEqual(res3.status, 201, `Expected 201, got ${res3.status}`);
    assert.strictEqual(res3.body.success, true);
    assert.strictEqual(res3.body.data.report.name, 'Complete Blood Count (CBC)');
    assert.strictEqual(res3.body.data.report.isPlaceholderDemo, true);
    console.log('  ✅ Test 3 Passed: Safe lab diagnostic record added successfully\n');
    passed++;

    // Test 4: Paramedic attempting to PUT patient profile is forbidden (403)
    console.log('▶ Test 4: Paramedic attempting PUT /api/patient/profile is forbidden (403)');
    const res4 = await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${paramedicToken}` },
      },
      { bloodGroup: 'O+ Positive' }
    );
    assert.strictEqual(res4.status, 403, `Expected 403, got ${res4.status}`);
    assert.strictEqual(res4.body.success, false);
    console.log('  ✅ Test 4 Passed: Non-patient role forbidden from modifying medical profiles\n');
    passed++;

    // Test 5: Unauthenticated request to /api/patient/profile is rejected (401)
    console.log('▶ Test 5: Unauthenticated request to /api/patient/profile returns 401 Unauthorized');
    const res5 = await makeRequest({ path: '/api/patient/profile' });
    assert.strictEqual(res5.status, 401, `Expected 401, got ${res5.status}`);
    assert.strictEqual(res5.body.success, false);
    console.log('  ✅ Test 5 Passed: Unauthenticated access blocked\n');
    passed++;

    console.log(`========================================`);
    console.log(`🎉 ALL PROFILE TESTS PASSED: ${passed}/${passed + failed}`);
    console.log(`========================================\n`);
  } catch (err) {
    console.error(`❌ Profile Test Failed:`, err.message);
    failed++;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runPatientProfileTests();
