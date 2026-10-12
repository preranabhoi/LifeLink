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
}

/**
 * Mock / Demo SMS Provider for Development & Presentation
 */
class MockSmsProvider extends SmsProvider {
  async sendOtp(mobileNumber, otp, purpose) {
    if (config.isProduction) {
      throw new Error('SECURITY VIOLATION: MockSmsProvider cannot be used in production.');
    }

    // Only log in non-production environments
    console.log(`📱 [LifeLink SMS Demo] OTP for ${maskPhone(mobileNumber)} [${purpose}]: ${otp}`);

    return {
      delivered: true,
      provider: 'mock-demo',
      demoOtp: otp,
      message: 'Demo SMS generated successfully.',
    };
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
      throw err;
    }
  }
}

/**
 * Factory function to retrieve active SMS provider based on environment configuration
 */
export const getSmsProvider = () => {
  const gatewayUrl = process.env.SMS_GATEWAY_URL;
  const apiKey = process.env.SMS_GATEWAY_API_KEY;

  if (gatewayUrl) {
    return new WebhookSmsProvider(gatewayUrl, apiKey);
  }

  if (config.isProduction) {
    // In production without SMS credentials, fail safely
    throw new Error(
      'SMS_GATEWAY_URL or production SMS provider must be configured in environment for production deployments.'
    );
  }

  return new MockSmsProvider();
};
