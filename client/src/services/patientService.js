/**
 * LifeLink Patient Medical Profile Service
 */

import { api } from './api';

export const patientService = {
  // Fetch patient profile and clinical records from backend
  getProfile: async () => {
    return api.get('/patient/profile');
  },

  // Save/Update patient profile and clinical records to backend
  updateProfile: async (profileData) => {
    return api.put('/patient/profile', profileData);
  },

  // Add lab diagnostic report entry
  addLabReport: async (reportData) => {
    return api.post('/patient/lab-reports', reportData);
  },

  // Get patient's access audit trail
  getAuditTrail: async () => {
    return api.get('/patient/audit-trail');
  },
};

export default patientService;

