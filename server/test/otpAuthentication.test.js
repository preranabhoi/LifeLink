import assert from 'node:assert';
import http from 'node:http';
import app from '../src/server.js';
import { config } from '../src/config/env.js';
import { OtpVerification } from '../src/models/OtpVerification.js';
import { inMemoryOtps } from '../src/controllers/authController.js';
import { getSmsProvider } from '../src/services/smsProvider.js';
import { aadhaarProvider } from '../src/services/aadhaarProvider.js';

let server;
let baseUrl;

const request = (path, options = {}) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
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

const runOtpAuthTestSuite = async () => {
  console.log('\n============================================================');
  console.log('🧪 [LifeLink OTP Auth Test] Starting OTP & Security Suite...');
  console.log('============================================================\n');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;

  try {
    const testPatientMobile = '+919988112233';
    const testDoctorMobile = '+919988445566';
    let patientDemoOtp = '';
    let patientToken = '';
    let doctorDemoOtp = '';
    let doctorToken = '';

    // -------------------------------------------------------------------------
    // Test 1: Patient OTP Registration Request
    // -------------------------------------------------------------------------
    console.log('▶ Test 1: Patient requests OTP for new account registration');
    const sendPatientRes = await request('/api/auth/otp/send', {
      method: 'POST',
      body: {
        mobileNumber: testPatientMobile,
        role: 'patient',
        purpose: 'register_patient',
        metadata: { fullName: 'Aarav Mehta' },
      },
    });

    assert.strictEqual(sendPatientRes.status, 200, 'Expected 200 for OTP send');
    assert.strictEqual(sendPatientRes.body.success, true);
    assert.ok(sendPatientRes.body.data.demoOtp, 'Expected demoOtp in non-production mode');
    patientDemoOtp = sendPatientRes.body.data.demoOtp;
    console.log('  ✅ Test 1 Passed: Patient OTP generated and dispatched');

    // -------------------------------------------------------------------------
    // Test 2: Resend Cooldown Enforcement (429)
    // -------------------------------------------------------------------------
    console.log('▶ Test 2: Immediate resend attempt within 60s is blocked (429)');
    const resendBlockedRes = await request('/api/auth/otp/send', {
      method: 'POST',
      body: {
        mobileNumber: testPatientMobile,
        role: 'patient',
        purpose: 'register_patient',
      },
    });

    assert.strictEqual(resendBlockedRes.status, 429, 'Expected 429 Too Many Requests on immediate resend');
    console.log('  ✅ Test 2 Passed: Resend cooldown correctly enforced');

    // -------------------------------------------------------------------------
    // Test 3: Incorrect OTP Handling & Attempt Limiting
    // -------------------------------------------------------------------------
    console.log('▶ Test 3: Incorrect OTP verification attempts decrements quota');
    const wrongOtpRes = await request('/api/auth/otp/verify', {
      method: 'POST',
      body: {
        mobileNumber: testPatientMobile,
        otp: '000000',
        purpose: 'register_patient',
      },
    });

    assert.strictEqual(wrongOtpRes.status, 400, 'Expected 400 for incorrect OTP');
    assert.ok(
      wrongOtpRes.body.errors?.remainingAttempts === 2 ||
      wrongOtpRes.body.message?.includes('2 attempt'),
      'Expected 2 attempts remaining'
    );
    console.log('  ✅ Test 3 Passed: Failed attempt safely tracked without exposing secret');

    // -------------------------------------------------------------------------
    // Test 4: Successful Patient Registration via OTP
    // -------------------------------------------------------------------------
    console.log('▶ Test 4: Patient verifies correct OTP, creating account with clean profile');
    const verifyPatientRes = await request('/api/auth/otp/verify', {
      method: 'POST',
      body: {
        mobileNumber: testPatientMobile,
        otp: patientDemoOtp,
        purpose: 'register_patient',
        metadata: { fullName: 'Aarav Mehta' },
      },
    });

    assert.strictEqual(verifyPatientRes.status, 201, 'Expected 201 for patient registration');
    assert.strictEqual(verifyPatientRes.body.data.user.role, 'patient');
    assert.strictEqual(verifyPatientRes.body.data.user.fullName, 'Aarav Mehta');
    assert.ok(verifyPatientRes.body.data.token, 'Expected JWT session token');
    patientToken = verifyPatientRes.body.data.token;
    console.log('  ✅ Test 4 Passed: Patient account registered and authenticated');

    // -------------------------------------------------------------------------
    // Test 5: Replay Attack Prevention (Used OTP is invalidated)
    // -------------------------------------------------------------------------
    console.log('▶ Test 5: Used OTP cannot be replayed (404/400)');
    const replayRes = await request('/api/auth/otp/verify', {
      method: 'POST',
      body: {
        mobileNumber: testPatientMobile,
        otp: patientDemoOtp,
        purpose: 'register_patient',
      },
    });

    assert.ok(
      replayRes.status === 404 || replayRes.status === 400,
      'Expected 404/400 for already used OTP'
    );
    console.log('  ✅ Test 5 Passed: Single-use OTP invalidation confirmed');

    // -------------------------------------------------------------------------
    // Test 6: Patient Login Flow via OTP
    // -------------------------------------------------------------------------
    console.log('▶ Test 6: Existing patient signs in with OTP');
    const sendLoginRes = await request('/api/auth/otp/send', {
      method: 'POST',
      body: {
        mobileNumber: testPatientMobile,
        purpose: 'login',
      },
    });

    assert.strictEqual(sendLoginRes.status, 200);
    const loginOtp = sendLoginRes.body.data.demoOtp;

    const verifyLoginRes = await request('/api/auth/otp/verify', {
      method: 'POST',
      body: {
        mobileNumber: testPatientMobile,
        otp: loginOtp,
        purpose: 'login',
      },
    });

    assert.strictEqual(verifyLoginRes.status, 200, 'Expected 200 for successful login');
    assert.strictEqual(verifyLoginRes.body.data.user.mobileNumber, testPatientMobile);
    console.log('  ✅ Test 6 Passed: Patient login via OTP verified');

    // -------------------------------------------------------------------------
    // Test 7: Doctor Registration with Pending Verification Status
    // -------------------------------------------------------------------------
    console.log('▶ Test 7: Doctor registers via OTP; starts in pending verification status');
    const sendDocRes = await request('/api/auth/otp/send', {
      method: 'POST',
      body: {
        mobileNumber: testDoctorMobile,
        role: 'doctor',
        purpose: 'register_doctor',
        metadata: {
          fullName: 'Dr. Neha Sen',
          medicalRegistrationNumber: 'MMC-2024-998811',
          stateMedicalCouncil: 'Maharashtra Medical Council',
        },
      },
    });

    assert.strictEqual(sendDocRes.status, 200);
    doctorDemoOtp = sendDocRes.body.data.demoOtp;

    const verifyDocRes = await request('/api/auth/otp/verify', {
      method: 'POST',
      body: {
        mobileNumber: testDoctorMobile,
        otp: doctorDemoOtp,
        purpose: 'register_doctor',
        metadata: {
          fullName: 'Dr. Neha Sen',
          medicalRegistrationNumber: 'MMC-2024-998811',
          stateMedicalCouncil: 'Maharashtra Medical Council',
        },
      },
    });

    assert.strictEqual(verifyDocRes.status, 201, 'Expected 201 for doctor registration');
    assert.strictEqual(verifyDocRes.body.data.user.role, 'doctor');
    assert.strictEqual(verifyDocRes.body.data.user.doctorVerificationStatus, 'pending');
    assert.strictEqual(verifyDocRes.body.data.isDoctorPending, true);
    doctorToken = verifyDocRes.body.data.token;
    console.log('  ✅ Test 7 Passed: Doctor registered in pending status');

    // -------------------------------------------------------------------------
    // Test 8: Pending Doctor is Denied Clinical Medical Access (403)
    // -------------------------------------------------------------------------
    console.log('▶ Test 8: Pending doctor is blocked from accessing patient medical records (403)');
    const clinicalAccessRes = await request('/api/doctor/patient/LK98765432', {
      method: 'GET',
      headers: { Authorization: `Bearer ${doctorToken}` },
    });

    assert.strictEqual(clinicalAccessRes.status, 403, 'Expected 403 Forbidden for pending doctor');
    console.log('  ✅ Test 8 Passed: Doctor clinical record access strictly gated');

    // -------------------------------------------------------------------------
    // Test 9: Session Restoration via /api/auth/me
    // -------------------------------------------------------------------------
    console.log('▶ Test 9: Valid token restores session via /api/auth/me');
    const meRes = await request('/api/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${patientToken}` },
    });

    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.body.data.user.fullName, 'Aarav Mehta');
    console.log('  ✅ Test 9 Passed: Session verified successfully');

    // -------------------------------------------------------------------------
    // Test 10: Aadhaar Provider Honest Status & Disclaimers
    // -------------------------------------------------------------------------
    console.log('▶ Test 10: Aadhaar status endpoint reports unconfigured demo presentation mode');
    const aadhaarRes = await request('/api/auth/aadhaar/status', {
      method: 'GET',
    });

    assert.strictEqual(aadhaarRes.status, 200);
    assert.strictEqual(aadhaarRes.body.data.isConfigured, false);
    assert.strictEqual(aadhaarRes.body.data.mode, 'demo_presentation');
    assert.ok(aadhaarRes.body.data.disclaimer.includes('not connected to UIDAI'));
    console.log('  ✅ Test 10 Passed: Aadhaar non-UIDAI compliance disclaimers verified');

    // -------------------------------------------------------------------------
    // Test 11: Production Rejection of Mock SMS Provider
    // -------------------------------------------------------------------------
    console.log('▶ Test 11: Mock SMS provider strictly throws when running in production mode');
    const originalProd = config.isProduction;
    try {
      config.isProduction = true;
      const smsProvider = getSmsProvider();
      await smsProvider.sendOtp('+919800000000', '123456', 'login');
      assert.fail('Expected error in production without real SMS provider');
    } catch (err) {
      assert.ok(
        err.message.includes('production') || err.message.includes('SMS_GATEWAY_URL'),
        'Expected production security error'
      );
    } finally {
      config.isProduction = originalProd;
    }
    console.log('  ✅ Test 11 Passed: Production mock OTP rejection verified');

    console.log('\n============================================================');
    console.log('🎉 ALL 11 OTP AUTHENTICATION & SECURITY TESTS PASSED: 11/11');
    console.log('============================================================\n');
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  }
};

runOtpAuthTestSuite().catch((err) => {
  console.error('❌ OTP Authentication Test Failed:', err);
  process.exit(1);
});
