import { api } from './api';

/**
 * QR Code Service
 * Handles fetching, rotating, revoking, and resolving emergency QR tokens.
 */
export const qrService = {
  /**
   * Fetch active QR token & payload for authenticated patient
   */
  getMyQR: async () => {
    return await api.get('/qr/my-qr');
  },

  /**
   * Generate an initial cryptographically random QR token
   */
  generateQR: async () => {
    return await api.post('/qr/generate', {});
  },

  /**
   * Rotate and generate a fresh cryptographically random QR token
   */
  regenerateQR: async () => {
    return await api.post('/qr/regenerate', {});
  },

  /**
   * Revoke patient's emergency QR token immediately
   */
  revokeQR: async () => {
    return await api.post('/qr/revoke', {});
  },

  /**
   * Resolve a scanned QR token to retrieve emergency / medical profile (Paramedic / Doctor only)
   * @param {string} qrToken - Scanned QR token or JSON payload
   * @param {string} role - Active responder role ('doctor' | 'paramedic')
   */
  resolveQR: async (qrToken, role = 'doctor') => {
    return await api.post('/qr/resolve', { qrToken, role });
  },
};

export default qrService;
