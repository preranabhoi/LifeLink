import { api } from './api';

/**
 * Doctor Service - Credential Submission, Status Checking, and Patient Records
 */
export const doctorService = {
  /**
   * Submit or update doctor credentials (Registration No + State Medical Council)
   */
  submitCredentials: async (credentials) => {
    return await api.put('/doctor/credentials', credentials);
  },

  /**
   * Fetch current doctor's verification status
   */
  getVerificationStatus: async () => {
    return await api.get('/doctor/status');
  },

  /**
   * Fetch full patient medical record (requires approved status)
   * @param {string} patientIdentifier - LifeLink ID or Mongo ID
   */
  getPatientMedicalRecord: async (patientIdentifier) => {
    return await api.get(`/doctor/patient/${encodeURIComponent(patientIdentifier)}`);
  },
};

export default doctorService;
