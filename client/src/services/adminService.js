import { api } from './api';

/**
 * Admin Service - Doctor Credential Verification & Audit Logging
 */
export const adminService = {
  /**
   * Get all doctors with optional status filter ('pending' | 'approved' | 'rejected')
   */
  getDoctors: async (status = '') => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return await api.get(`/admin/doctors${query}`);
  },

  /**
   * Get pending doctor verification applications
   */
  getPendingDoctors: async () => {
    return await api.get('/admin/doctors/pending');
  },

  /**
   * Approve or reject a doctor's credential application with audit reason
   * @param {string} doctorId - Doctor Mongo ID
   * @param {string} status - 'approved' | 'rejected'
   * @param {string} reason - Justification for audit trail
   */
  verifyDoctor: async (doctorId, status, reason = '') => {
    return await api.put(`/admin/doctors/${doctorId}/verify`, { status, reason });
  },

  /**
   * Get system-wide audit access history
   */
  getAuditLogs: async (limit = 50) => {
    return await api.get(`/admin/audit-logs?limit=${limit}`);
  },
};

export default adminService;
