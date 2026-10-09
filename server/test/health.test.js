/**
 * LifeLink Backend Health & Database Endpoint Integration Test
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import http from 'node:http';
import app from '../src/server.js';
import { disconnectDB } from '../src/config/db.js';

const TEST_PORT = 5055;

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${TEST_PORT}${path}`, (res) => {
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
    }).on('error', reject);
  });
}

async function runTests() {
  console.log('🧪 [LifeLink Test] Starting Backend Health & Database Integration Tests...\n');
  let server = null;
  let passed = 0;
  let failed = 0;

  try {
    server = await new Promise((resolve) => {
      const s = app.listen(TEST_PORT, () => resolve(s));
    });

    // Test 1: GET /api/health
    console.log('▶ Test 1: GET /api/health returns 200 and standard format');
    const res1 = await makeRequest('/api/health');
    assert.strictEqual(res1.status, 200, `Expected status 200, got ${res1.status}`);
    assert.strictEqual(res1.body.success, true, 'Expected success === true');
    assert.strictEqual(res1.body.data.service, 'LifeLink API', 'Expected service === "LifeLink API"');
    assert.ok(res1.body.data.uptime, 'Expected uptime object in payload');
    assert.ok(res1.body.data.database, 'Expected database summary in payload');
    assert.ok(res1.body.timestamp, 'Expected timestamp string in payload');
    console.log('  ✅ Test 1 Passed: /api/health responds with valid payload\n');
    passed++;

    // Test 2: GET /api/health/db
    console.log('▶ Test 2: GET /api/health/db returns 200 and sanitized database status');
    const res2 = await makeRequest('/api/health/db');
    assert.strictEqual(res2.status, 200, `Expected status 200, got ${res2.status}`);
    assert.strictEqual(res2.body.success, true, 'Expected success === true');
    assert.strictEqual(res2.body.data.database, 'MongoDB Atlas', 'Expected database name in payload');
    assert.ok('isConnected' in res2.body.data, 'Expected isConnected boolean in payload');
    assert.ok('ping' in res2.body.data, 'Expected ping probe result in payload');
    assert.strictEqual(typeof res2.body.data.recommendation, 'string', 'Expected recommendation string');
    console.log('  ✅ Test 2 Passed: /api/health/db responds with sanitized database info\n');
    passed++;

    // Test 3: GET /api/nonexistent-route returns 404 in standard format
    console.log('▶ Test 3: GET /api/unknown-route returns 404 with standardized error response');
    const res3 = await makeRequest('/api/unknown-endpoint');
    assert.strictEqual(res3.status, 404, `Expected status 404, got ${res3.status}`);
    assert.strictEqual(res3.body.success, false, 'Expected success === false');
    assert.ok(res3.body.message.includes('not found'), 'Expected 404 error message');
    console.log('  ✅ Test 3 Passed: 404 handler functions properly\n');
    passed++;

    console.log(`========================================`);
    console.log(`🎉 ALL INTEGRATION TESTS PASSED: ${passed}/${passed + failed}`);
    console.log(`========================================\n`);
  } catch (error) {
    console.error(`❌ Integration Test Failed:`, error.message);
    failed++;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
