import crypto from 'crypto';
import { config } from '../config/env.js';

/**
 * Normalizes phone number to standard format
 */
export const normalizeMobile = (phone) => {
  if (!phone) return '';
  const cleaned = phone.replace(/[^\d+]/g, '').trim();
  // If 10 digits without country code, default to Indian +91
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  return cleaned;
};

/**
 * Masks phone number for secure logging (e.g. "+91 98****3210")
 */
export const maskPhone = (phone) => {
  if (!phone || phone.length < 6) return '******';
  const head = phone.slice(0, 4);
  const tail = phone.slice(-4);
  return `${head}****${tail}`;
};

/**
 * Generates a cryptographically secure 6-digit numeric OTP
 */
export const generateSecureOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

/**
 * Hashes OTP using HMAC-SHA256 with secret salt
 */
export const hashOtp = (otp) => {
  return crypto
    .createHmac('sha256', config.jwtSecret)
    .update(String(otp).trim())
    .digest('hex');
};

/**
 * Secure constant-time comparison of candidate OTP against stored hash
 */
export const verifyOtpHash = (candidateOtp, storedHash) => {
  if (!candidateOtp || !storedHash) return false;
  const candidateHash = hashOtp(candidateOtp);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'utf8'),
      Buffer.from(storedHash, 'utf8')
    );
  } catch (err) {
    return false;
  }
};

/**
 * SMS Provider Interface & Implementations
 */
class SmsProvider {
  /**
   * Dispatches OTP to the given mobile number
   * @param {string} mobileNumber
   * @param {string} otp
   * @param {string} purpose
   * @returns {Promise<{ delivered: boolean, provider: string, demoOtp?: string }>}
   */
  async sendOtp(mobileNumber, otp, purpose) {
    throw new Error('sendOtp must be implemented by concrete SMS provider');
  }

  isConfigured() {
    return false;
  }

  getStatus() {
    return {
      isConfigured: false,
      provider: 'none',
      channel: 'sms',
      mode: 'unconfigured',
    };
  }
}

/**
 * Mock / Demo SMS Provider for Development & Presentation
 */
class MockSmsProvider extends SmsProvider {
  isConfigured() {
    return true;
  }

  getStatus() {
    return {
      isConfigured: false,
      provider: 'mock-demo',
      channel: 'sms',
      mode: config.isProduction ? 'unconfigured' : 'development_mock',
      message: config.isProduction
        ? 'SMS verification is not configured yet.'
        : 'Development Demo Mode (Simulated SMS OTP)',
    };
  }

  async sendOtp(mobileNumber, otp, purpose) {
    if (config.isProduction) {
      throw new Error(
        'SECURITY FATAL: MockSmsProvider cannot be used in production. Please configure an SMS provider (Twilio, Fast2SMS, or HTTP Gateway).'
      );
    }

    console.log(`📱 [LifeLink SMS Demo] OTP for ${maskPhone(mobileNumber)} [${purpose}]: ${otp}`);

    return {
      delivered: true,
      provider: 'mock-demo',
      demoOtp: otp,
      message: `Development OTP generated for ${maskPhone(mobileNumber)}.`,
    };
  }
}

/**
 * Twilio REST API SMS Provider (Official Twilio REST API via native fetch)
 */
class TwilioSmsProvider extends SmsProvider {
  constructor({ accountSid, authToken, fromPhone }) {
    super();
    this.accountSid = accountSid;
    this.authToken = authToken;
    this.fromPhone = fromPhone;
  }

  isConfigured() {
    return Boolean(
      this.accountSid &&
      this.authToken &&
      this.fromPhone &&
      !this.accountSid.includes('your_')
    );
  }

  getStatus() {
    const configured = this.isConfigured();
    return {
      isConfigured: configured,
      provider: 'twilio',
      channel: 'sms',
      mode: configured ? 'live' : 'unconfigured',
      fromPhone: this.fromPhone ? maskPhone(this.fromPhone) : null,
    };
  }

  async sendOtp(mobileNumber, otp, purpose) {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`;
    const message = `Your LifeLink emergency health access verification code is: ${otp}. Valid for 5 minutes. Do not share this code.`;

    const bodyParams = new URLSearchParams({
      To: mobileNumber,
      From: this.fromPhone,
      Body: message,
    });

    const basicAuth = Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64');

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${basicAuth}`,
        },
        body: bodyParams.toString(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Twilio error HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        delivered: true,
        provider: 'twilio',
        sid: data.sid,
      };
    } catch (err) {
      console.error(`❌ [SMS Provider] Twilio delivery failed to ${maskPhone(mobileNumber)}:`, err.message);
      throw new Error(`Failed to send SMS via Twilio: ${err.message}`);
    }
  }
}

/**
 * Fast2SMS API Provider (Popular Indian SMS Gateway)
 */
class Fast2SmsProvider extends SmsProvider {
  constructor(apiKey) {
    super();
    this.apiKey = apiKey;
  }

  isConfigured() {
    return Boolean(this.apiKey && !this.apiKey.includes('your_'));
  }

  getStatus() {
    const configured = this.isConfigured();
    return {
      isConfigured: configured,
      provider: 'fast2sms',
      channel: 'sms',
      mode: configured ? 'live' : 'unconfigured',
    };
  }

  async sendOtp(mobileNumber, otp, purpose) {
    // Fast2SMS takes 10-digit number without +91
    const rawNumber = mobileNumber.replace('+91', '').replace(/\D/g, '').slice(-10);
    const message = `Your LifeLink verification code is ${otp}. Valid for 5 minutes.`;

    try {
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          numbers: rawNumber,
        }),
      });

      if (!response.ok) {
        throw new Error(`Fast2SMS HTTP ${response.status}`);
      }

      return {
        delivered: true,
        provider: 'fast2sms',
      };
    } catch (err) {
      console.error(`❌ [SMS Provider] Fast2SMS delivery failed:`, err.message);
      throw new Error(`Failed to send SMS via Fast2SMS: ${err.message}`);
    }
  }
}

/**
 * Generic HTTP Webhook SMS Gateway Provider
 */
class WebhookSmsProvider extends SmsProvider {
  constructor(gatewayUrl, apiKey) {
    super();
    this.gatewayUrl = gatewayUrl;
    this.apiKey = apiKey;
  }

  isConfigured() {
    return Boolean(this.gatewayUrl && !this.gatewayUrl.includes('example.com'));
  }

  getStatus() {
    const configured = this.isConfigured();
    return {
      isConfigured: configured,
      provider: 'webhook-gateway',
      channel: 'sms',
      mode: configured ? 'live' : 'unconfigured',
      gatewayUrl: this.gatewayUrl ? this.gatewayUrl.split('?')[0] : null,
    };
  }

  async sendOtp(mobileNumber, otp, purpose) {
    try {
      const response = await fetch(this.gatewayUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify({
          to: mobileNumber,
          message: `Your LifeLink emergency health access verification code is: ${otp}. Valid for 5 minutes. Do not share this code.`,
          purpose,
        }),
      });

      if (!response.ok) {
        throw new Error(`SMS gateway returned HTTP ${response.status}`);
      }

      return {
        delivered: true,
        provider: 'webhook-gateway',
      };
    } catch (err) {
      console.error(`❌ [SMS Provider] Webhook gateway delivery failed: ${err.message}`);
      throw new Error(`Failed to send SMS via Webhook: ${err.message}`);
    }
  }
}

/**
 * Factory function to retrieve active SMS provider based on environment configuration
 */
export const getSmsProvider = () => {
  const providerType = (process.env.SMS_PROVIDER || '').toLowerCase();

  // 1. Twilio
  if (
    providerType === 'twilio' ||
    (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
  ) {
    const twilio = new TwilioSmsProvider({
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      fromPhone: process.env.TWILIO_FROM_PHONE,
    });
    if (twilio.isConfigured()) return twilio;
  }

  // 2. Fast2SMS
  if (providerType === 'fast2sms' || process.env.FAST2SMS_API_KEY) {
    const fast2sms = new Fast2SmsProvider(process.env.FAST2SMS_API_KEY);
    if (fast2sms.isConfigured()) return fast2sms;
  }

  // 3. Generic Webhook Gateway
  if (providerType === 'webhook' || process.env.SMS_GATEWAY_URL) {
    const webhook = new WebhookSmsProvider(
      process.env.SMS_GATEWAY_URL,
      process.env.SMS_GATEWAY_API_KEY
    );
    if (webhook.isConfigured()) return webhook;
  }

  // 4. In production with no SMS credentials configured, throw explicit error
  if (config.isProduction) {
    throw new Error(
      'SMS verification is not configured yet. Configure TWILIO_ACCOUNT_SID, FAST2SMS_API_KEY, or SMS_GATEWAY_URL in environment variables.'
    );
  }

  // 5. Default to Mock in development
  return new MockSmsProvider();
};

/**
 * Returns diagnostic configuration status of the SMS provider
 */
export const getSmsProviderStatus = () => {
  try {
    const provider = getSmsProvider();
    return provider.getStatus();
  } catch (err) {
    return {
      isConfigured: false,
      provider: 'none',
      channel: 'sms',
      mode: 'unconfigured',
      message: err.message,
    };
  }
};
