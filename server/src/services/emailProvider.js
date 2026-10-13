import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

/**
 * Masks email address for secure logging and display (e.g. "r****h@example.com")
 */
export const maskEmail = (email) => {
  if (!email || !email.includes('@')) return '******';
  const [local, domain] = email.trim().split('@');
  if (local.length <= 2) {
    return `${local[0]}*@${domain}`;
  }
  const head = local[0];
  const tail = local[local.length - 1];
  return `${head}****${tail}@${domain}`;
};

/**
 * Generates branded LifeLink HTML email template for OTP delivery
 */
export const generateLifeLinkEmailTemplate = (otp, purpose, expiryMinutes = 5) => {
  const purposeTitle =
    purpose === 'login'
      ? 'Sign In Verification'
      : purpose === 'register_patient'
      ? 'Patient Registration Verification'
      : purpose === 'register_doctor'
      ? 'Doctor Credential Verification'
      : purpose === 'register_paramedic'
      ? 'Paramedic Account Verification'
      : 'Emergency Identity Verification';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>LifeLink Verification Code</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 24px; }
    .container { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: linear-gradient(135deg, #0369a1, #0284c7); padding: 28px 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 4px 0 0; font-size: 13px; opacity: 0.9; }
    .content { padding: 32px 24px; }
    .purpose { font-size: 14px; font-weight: 600; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
    .title { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .desc { font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 24px; }
    .otp-box { background: #f0f9ff; border: 2px dashed #0284c7; border-radius: 12px; padding: 20px; text-align: center; margin: 0 0 24px; }
    .otp-code { font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #0369a1; margin: 0; }
    .expiry { font-size: 12px; color: #64748b; margin-top: 8px; }
    .warning { background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 12px 16px; font-size: 12px; color: #92400e; line-height: 1.5; margin-bottom: 24px; }
    .footer { border-top: 1px solid #f1f5f9; padding: 20px 24px; font-size: 11px; color: #94a3b8; text-align: center; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>LifeLink 🩺⚡</h1>
      <p>Emergency Health Information Access • Team LifeSync</p>
    </div>
    <div class="content">
      <div class="purpose">${purposeTitle}</div>
      <h2 class="title">Your One-Time Verification Code</h2>
      <p class="desc">
        You requested a verification code to authenticate your LifeLink healthcare account. Please enter the code below to complete your verification:
      </p>
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <div class="expiry">Expires in ${expiryMinutes} minutes • Single-use code</div>
      </div>
      <div class="warning">
        <strong>Security Warning:</strong> Never share this code with anyone, including healthcare or hospital staff. LifeLink will never ask for your verification code outside the official application.
      </div>
      <p class="desc" style="font-size: 12px; color: #64748b; margin-bottom: 0;">
        If you did not request this verification code, please ignore this email or review your account security.
      </p>
    </div>
    <div class="footer">
      LifeLink Emergency System • Developed by Team LifeSync<br>
      This is an automated system notification. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>
  `;
};

/**
 * Email Provider Abstract Interface
 */
class EmailProvider {
  /**
   * Sends OTP email to recipient
   * @param {string} email
   * @param {string} otp
   * @param {string} purpose
   * @returns {Promise<{ delivered: boolean, provider: string, demoOtp?: string }>}
   */
  async sendOtpEmail(email, otp, purpose) {
    throw new Error('sendOtpEmail must be implemented by concrete email provider');
  }

  isConfigured() {
    return false;
  }
}

/**
 * Mock / Development Email Provider
 */
class MockEmailProvider extends EmailProvider {
  isConfigured() {
    return true;
  }

  getStatus() {
    return {
      isConfigured: false,
      provider: 'mock-demo',
      channel: 'email',
      mode: config.isProduction ? 'unconfigured' : 'development_mock',
      message: config.isProduction
        ? 'Email verification is not configured yet.'
        : 'Development Demo Mode (Simulated Email OTP)',
    };
  }

  async sendOtpEmail(email, otp, purpose) {
    if (config.isProduction) {
      throw new Error(
        'SECURITY FATAL: MockEmailProvider cannot be used in production. Please configure SMTP or a valid transactional email service.'
      );
    }

    console.log(`📧 [LifeLink Email Demo] OTP for ${maskEmail(email)} [${purpose}]: ${otp}`);

    return {
      delivered: true,
      provider: 'mock-demo',
      demoOtp: otp,
      message: `Development OTP generated for ${maskEmail(email)}.`,
    };
  }
}

/**
 * Real SMTP Email Provider via Nodemailer
 */
class SmtpEmailProvider extends EmailProvider {
  constructor({ host, port, user, pass, secure, from }) {
    super();
    this.host = host || 'smtp.gmail.com';
    this.port = parseInt(port, 10) || 587;
    this.user = user;
    this.pass = pass;
    this.secure = secure === 'true' || this.port === 465;
    this.from = from || `LifeLink Emergency <${user}>`;

    const isGmail =
      this.host === 'smtp.gmail.com' ||
      (typeof this.user === 'string' && this.user.endsWith('@gmail.com'));

    const transportOpts = isGmail
      ? {
          service: 'gmail',
          auth: {
            user: this.user,
            pass: this.pass,
          },
        }
      : {
          host: this.host,
          port: this.port,
          secure: this.secure,
          auth: {
            user: this.user,
            pass: this.pass,
          },
        };

    this.transporter = nodemailer.createTransport(transportOpts);
  }

  isConfigured() {
    return Boolean(
      this.user &&
      this.pass &&
      !this.user.includes('your_') &&
      !this.pass.includes('your_') &&
      !this.user.includes('example.com')
    );
  }

  getStatus() {
    const configured = this.isConfigured();
    return {
      isConfigured: configured,
      provider: 'smtp',
      channel: 'email',
      mode: configured ? 'live' : 'unconfigured',
      host: this.host || null,
      port: this.port || null,
      from: this.from || null,
    };
  }

  async sendOtpEmail(email, otp, purpose) {
    if (!this.isConfigured()) {
      throw new Error(
        'Email credentials are not configured. Please set SMTP_USER and SMTP_PASS (Gmail 16-character App Password) in server/.env.'
      );
    }

    const html = generateLifeLinkEmailTemplate(otp, purpose);
    const subject = `Your LifeLink Verification Code: ${otp}`;

    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to: email,
        subject,
        html,
        text: `Your LifeLink verification code is: ${otp}. Valid for 5 minutes. Do not share this code.`,
      });

      return {
        delivered: true,
        provider: 'smtp',
        messageId: info.messageId,
      };
    } catch (err) {
      console.error(`❌ [Email Provider] SMTP delivery failed to ${maskEmail(email)}:`, err.message);
      throw new Error(`Failed to send verification email: ${err.message}`);
    }
  }
}

/**
 * Resend API Transactional Email Provider (Zero-config HTTP API)
 */
class ResendEmailProvider extends EmailProvider {
  constructor(apiKey, from) {
    super();
    this.apiKey = apiKey;
    this.from = from || 'LifeLink <onboarding@resend.dev>';
  }

  isConfigured() {
    return Boolean(this.apiKey && !this.apiKey.includes('your_'));
  }

  getStatus() {
    const configured = this.isConfigured();
    return {
      isConfigured: configured,
      provider: 'resend',
      channel: 'email',
      mode: configured ? 'live' : 'unconfigured',
      from: this.from || null,
    };
  }

  async sendOtpEmail(email, otp, purpose) {
    const html = generateLifeLinkEmailTemplate(otp, purpose);
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          from: this.from,
          to: [email],
          subject: `Your LifeLink Verification Code: ${otp}`,
          html,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      return {
        delivered: true,
        provider: 'resend',
        id: data.id,
      };
    } catch (err) {
      console.error(`❌ [Email Provider] Resend API failed:`, err.message);
      throw new Error(`Failed to dispatch email via Resend: ${err.message}`);
    }
  }
}

/**
 * Factory function to retrieve active Email Provider
 */
export const getEmailProvider = () => {
  const providerType = (process.env.EMAIL_PROVIDER || '').toLowerCase();

  // 1. Resend API
  if (
    providerType === 'resend' ||
    (process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes('your_'))
  ) {
    const resend = new ResendEmailProvider(
      process.env.RESEND_API_KEY,
      process.env.EMAIL_FROM
    );
    if (resend.isConfigured()) return resend;
  }

  // 2. Standard SMTP / Gmail
  if (
    providerType === 'smtp' ||
    providerType === 'gmail' ||
    Boolean(
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      !process.env.SMTP_USER.includes('your_') &&
      !process.env.SMTP_PASS.includes('your_')
    )
  ) {
    const smtp = new SmtpEmailProvider({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      secure: process.env.SMTP_SECURE,
      from: process.env.EMAIL_FROM,
    });
    if (smtp.isConfigured()) return smtp;
  }

  // 3. In production, strictly reject unconfigured email provider
  if (config.isProduction || process.env.NODE_ENV === 'production') {
    throw new Error(
      'Production error: Email verification provider is not configured. Please configure SMTP (Gmail App Password) or RESEND_API_KEY.'
    );
  }

  // 4. For non-production test environments, use MockEmailProvider
  return new MockEmailProvider();
};

/**
 * Returns diagnostic configuration status of the Email provider
 */
export const getEmailProviderStatus = () => {
  try {
    const provider = getEmailProvider();
    return provider.getStatus();
  } catch (err) {
    return {
      isConfigured: false,
      provider: 'none',
      channel: 'email',
      mode: 'unconfigured',
      message: err.message,
    };
  }
};
