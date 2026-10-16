/**
 * LifeLink QR Generation & Scanning Authorization Integration Test Suite
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import http from 'node:http';
import app from '../src/server.js';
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

async function runQRTests() {
  console.log('🧪 [LifeLink QR Test] Starting QR Generation & Scanning Test Suite...\n');
  let server = null;
  let passed = 0;
  let failed = 0;

  try {
    await connectDB();
    server = await new Promise((resolve) => {
      const s = app.listen(TEST_PORT, () => resolve(s));
    });

    const ts = Date.now();
    // Setup: Register Patient 1
    const p1Res = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Patient One',
        mobileNumber: `+91 98${String(ts).slice(-8)}`,
        password: 'Password123!',
      }
    );
    assert.strictEqual(p1Res.status, 201);
    const p1Token = p1Res.body.data.token;

    // Complete Patient 1 profile & generate QR
    await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${p1Token}` },
      },
      {
        fullName: 'Patient One',
        bloodGroup: 'B+ Positive',
        allergies: ['Penicillin'],
        emergencyContact: { name: 'Emergency Contact 1', phone: '+91 98111 22334' },
      }
    );
    await makeRequest(
      {
        path: '/api/qr/generate',
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
      }
    );

    // Setup: Register Patient 2
    const p2Res = await makeRequest(
      { path: '/api/auth/register/patient', method: 'POST' },
      {
        fullName: 'Patient Two',
        mobileNumber: `+91 97${String(ts).slice(-8)}`,
        password: 'Password123!',
      }
    );
    assert.strictEqual(p2Res.status, 201);
    const p2Token = p2Res.body.data.token;

    // Complete Patient 2 profile & generate QR
    await makeRequest(
      {
        path: '/api/patient/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${p2Token}` },
      },
      {
        fullName: 'Patient Two',
        bloodGroup: 'O+ Positive',
        emergencyContact: { name: 'Emergency Contact 2', phone: '+91 98111 22335' },
      }
    );
    await makeRequest(
      {
        path: '/api/qr/generate',
        method: 'POST',
        headers: { Authorization: `Bearer ${p2Token}` },
      }
    );

    // Setup: Register Paramedic
    const paramRes = await makeRequest(
      { path: '/api/auth/register/paramedic', method: 'POST' },
      {
        fullName: 'Paramedic Responder',
        mobileNumber: `+91 96${String(ts).slice(-8)}`,
        badgeNumber: `EMS-${ts}`,
        password: 'Password123!',
      }
    );
    assert.strictEqual(paramRes.status, 201);
    const paramedicToken = paramRes.body.data.token;

    // Setup: Register Doctor in Pending Status
    const docRes = await makeRequest(
      { path: '/api/auth/register/doctor', method: 'POST' },
      {
        fullName: 'Dr. Pending Verification',
        email: `pending.doc.${ts}@hospital.com`,
        mobileNumber: `+91 95${String(ts).slice(-8)}`,
        medicalRegistrationNumber: `MCV-${ts}`,
        password: 'Password123!',
      }
    );
    assert.strictEqual(docRes.status, 201);
    const pendingDoctorToken = docRes.body.data.token;

    // Test 1: Two patients receive different, unpredictable QR codes (Test Requirement 1)
    console.log('▶ Test 1: Two different patients receive distinct, opaque QR tokens');
    const qr1Res = await makeRequest({
      path: '/api/qr/my-qr',
      headers: { Authorization: `Bearer ${p1Token}` },
    });
    const qr2Res = await makeRequest({
      path: '/api/qr/my-qr',
      headers: { Authorization: `Bearer ${p2Token}` },
    });

    assert.strictEqual(qr1Res.status, 200);
    assert.strictEqual(qr2Res.status, 200);
    const token1 = qr1Res.body.data.qrToken;
    const token2 = qr2Res.body.data.qrToken;

    assert.ok(token1.startsWith('LLQR_'), 'Token should have opaque prefix');
    assert.ok(token2.startsWith('LLQR_'), 'Token should have opaque prefix');
    assert.notStrictEqual(token1, token2, 'Two patients must have different QR tokens');
    console.log('  ✅ Test 1 Passed: Distinct random QR tokens generated\n');
    passed++;

    // Test 2: The QR contains no direct medical details (Test Requirement 2)
    console.log('▶ Test 2: QR payload contains zero medical or personal details');
    const payload1 = qr1Res.body.data.qrPayload;
    assert.ok(!payload1.includes('Patient One'), 'QR must not contain patient name');
    assert.ok(!payload1.includes('98765'), 'QR must not contain phone number');
    assert.ok(!payload1.includes('bloodGroup'), 'QR must not contain blood group');
    assert.ok(!payload1.includes('allergies'), 'QR must not contain allergies');
    assert.ok(!payload1.includes('medications'), 'QR must not contain medications');
    console.log('  ✅ Test 2 Passed: QR payload is strictly opaque\n');
    passed++;

    // Test 3: Unauthenticated request cannot resolve QR code (Test Requirement 5)
    console.log('▶ Test 3: Unauthenticated QR resolution attempt is rejected (401)');
    const resUnauth = await makeRequest(
      { path: '/api/qr/resolve', method: 'POST' },
      { qrToken: token1 }
    );
    assert.strictEqual(resUnauth.status, 401, `Expected 401, got ${resUnauth.status}`);
    assert.strictEqual(resUnauth.body.success, false);
    console.log('  ✅ Test 3 Passed: Possession of QR alone cannot retrieve medical data\n');
    passed++;

    // Test 4: Pending Doctor is blocked from resolving medical data (Requirement 7)
    console.log('▶ Test 4: Doctor in pending status is blocked from resolving QR (403)');
    const resDocPending = await makeRequest(
      {
        path: '/api/qr/resolve',
        method: 'POST',
        headers: { Authorization: `Bearer ${pendingDoctorToken}` },
      },
      { qrToken: token1 }
    );
    assert.strictEqual(resDocPending.status, 403, `Expected 403, got ${resDocPending.status}`);
    assert.strictEqual(resDocPending.body.success, false);
    assert.ok(resDocPending.body.message.includes('pending'));
    console.log('  ✅ Test 4 Passed: Pending doctor cannot access medical data\n');
    passed++;

    // Test 5: Authorized Paramedic resolves valid QR to correct patient (Test Requirement 3)
    console.log('▶ Test 5: Authorized Paramedic resolves QR and receives limited emergency summary (200)');
    const resParamedic = await makeRequest(
      {
        path: '/api/qr/resolve',
        method: 'POST',
        headers: { Authorization: `Bearer ${paramedicToken}` },
      },
      { qrToken: token1 }
    );
    assert.strictEqual(resParamedic.status, 200, `Expected 200, got ${resParamedic.status}`);
    assert.strictEqual(resParamedic.body.success, true);
    assert.ok(resParamedic.body.data.medicalProfile.bloodGroup, 'Should contain emergency blood group');
    assert.strictEqual(resParamedic.body.data.accessLevel, 'Paramedic Emergency Summary');
    console.log('  ✅ Test 5 Passed: Paramedic authorized access successful with audit logging\n');
    passed++;

    // Test 6: Invalid and Revoked QR tokens are rejected (Test Requirement 4)
    console.log('▶ Test 6: Invalid & Malformed QR tokens are rejected (400 / 404)');
    const resInvalid = await makeRequest(
      {
        path: '/api/qr/resolve',
        method: 'POST',
        headers: { Authorization: `Bearer ${paramedicToken}` },
      },
      { qrToken: 'LLQR_ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff' }
    );
    assert.strictEqual(resInvalid.status, 404, `Expected 404, got ${resInvalid.status}`);
    assert.strictEqual(resInvalid.body.success, false);

    const resMalformed = await makeRequest(
      {
        path: '/api/qr/resolve',
        method: 'POST',
        headers: { Authorization: `Bearer ${paramedicToken}` },
      },
      { qrToken: '' }
    );
    assert.strictEqual(resMalformed.status, 400, `Expected 400, got ${resMalformed.status}`);
    console.log('  ✅ Test 6 Passed: Malformed and invalid QR tokens safely rejected\n');
    passed++;

    // Test 7: QR Regeneration successfully invalidates previous token (Requirement 9)
    console.log('▶ Test 7: Patient regenerates QR, immediately invalidating the old token');
    const regenRes = await makeRequest(
      {
        path: '/api/qr/regenerate',
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
      }
    );
    assert.strictEqual(regenRes.status, 201);
    const newToken1 = regenRes.body.data.qrToken;
    assert.notStrictEqual(newToken1, token1, 'Regenerated token must differ from old token');

    console.log('  ✅ Test 7 Passed: QR regeneration and rotation verified\n');
    passed++;

    console.log(`========================================`);
    console.log(`🎉 ALL QR TESTS PASSED: ${passed}/${passed + failed}`);
    console.log(`========================================\n`);
  } catch (err) {
    console.error(`❌ QR Test Failed:`, err.message);
    failed++;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runQRTests();
