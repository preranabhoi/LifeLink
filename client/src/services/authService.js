/**
 * LifeLink Authentication Service (Direct Email & Password Authentication)
 */

import { api } from './api';

export const authService = {
  // Login with identifier (email/phone/licence), password, and optional role
  login: async (identifier, password, role) => {
    return api.post('/auth/login', { identifier, password, role });
  },

  // Direct Register Patient
  registerPatient: async (patientData) => {
    return api.post('/auth/register/patient', patientData);
  },

  // Direct Register Doctor
  registerDoctor: async (doctorData) => {
    return api.post('/auth/register/doctor', doctorData);
  },

  // Direct Register Paramedic
  registerParamedic: async (paramedicData) => {
    return api.post('/auth/register/paramedic', paramedicData);
  },

  // Direct Register General (Role-based)
  register: async (userData) => {
    return api.post('/auth/register', userData);
  },

  // Get current authenticated user
  getMe: async () => {
    return api.get('/auth/me');
  },

  // Get diagnostic status for auth providers
  getProviderStatus: async () => {
    return api.get('/auth/providers/status');
  },

  // Get Aadhaar provider status
  getAadhaarStatus: async () => {
    return api.get('/auth/aadhaar/status');
  },

  // Patient profile endpoints
  getPatientProfile: async () => {
    return api.get('/patient/profile');
  },

  updatePatientMedicalProfile: async (profileData) => {
    return api.put('/patient/profile', profileData);
  },
};

export default authService;
