/**
 * Aadhaar & ABDM Identity Provider Interface
 * 
 * COMPLIANCE GUARANTEE:
 * LifeLink adheres to UIDAI Circulars & Digital Personal Data Protection (DPDP) Act 2023.
 * Raw 12-digit Aadhaar numbers and biometric records are NEVER stored.
 * Official verification requires an active AUA/KUA license or ABDM Sandbox gateway.
 */

export class AadhaarProvider {
  constructor() {
    this.gatewayUrl = process.env.AADHAAR_GATEWAY_URL || '';
    this.auaCode = process.env.AADHAAR_AUA_CODE || '';
    this.subAuaCode = process.env.AADHAAR_SUB_AUA_CODE || '';
    this.abdmClientId = process.env.ABDM_CLIENT_ID || '';
  }

  /**
   * Checks whether a genuine authorized UIDAI/ABDM provider integration is configured
   */
  isConfigured() {
    return Boolean(
      this.gatewayUrl &&
      this.auaCode &&
      !this.gatewayUrl.includes('example.com')
    );
  }

  /**
   * Returns honest configuration status and presentation metadata
   */
  getStatus() {
    const configured = this.isConfigured();
    return {
      isConfigured: configured,
      providerName: configured ? 'Authorized AUA/KUA Gateway' : 'None (Unconfigured)',
      mode: configured ? 'production_certified' : 'demo_presentation',
      disclaimer: 'Demo presentation mode only — not connected to UIDAI.',
      abdmReady: Boolean(this.abdmClientId),
      supportedFeatures: [
        'Aadhaar Paperless Offline e-KYC (XML/Share Code)',
        'ABHA Health ID Generation via ABDM Milestone 1',
        'Virtual ID (VID) Authentication',
      ],
      complianceNotice:
        'Official UIDAI verification requires an approved ASA/KUA service agreement. Never use ordinary mobile OTP as proof of Aadhaar verification.',
    };
  }

  /**
   * Initiates Aadhaar OTP verification through authorized gateway
   * Throws explicit error if provider is not configured.
   */
  async requestAadhaarOtp(maskedAadhaarOrVid) {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'AUTH_PROVIDER_UNAVAILABLE',
        message:
          'Official UIDAI / ABDM Sandbox integration is not configured in this environment. Demo presentation mode does not transmit data to government registries.',
      };
    }

    // Future implementation for certified ASA/KUA partner (NSDL, Protean, Karza, Signzy)
    throw new Error('Authorized UIDAI ASA gateway client not connected.');
  }

  /**
   * Verifies Aadhaar OTP via authorized gateway
   */
  async verifyAadhaarOtp(txnId, otp) {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'AUTH_PROVIDER_UNAVAILABLE',
        message: 'Aadhaar verification unavailable without active AUA credentials.',
      };
    }

    throw new Error('Authorized UIDAI ASA gateway client not connected.');
  }
}

export const aadhaarProvider = new AadhaarProvider();
export default aadhaarProvider;
