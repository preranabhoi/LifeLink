/**
 * LifeLink Authentication Service
 */

import { api } from './api';

export const authService = {
  // Login with identifier (email/phone/ID) and password
  login: async (identifier, password) => {
    return api.post('/auth/login', { identifier, password });
  },

  // Register Patient
  registerPatient: async (patientData) => {
    return api.post('/auth/register/patient', patientData);
  },

  // Register Doctor
  registerDoctor: async (doctorData) => {
    return api.post('/auth/register/doctor', doctorData);
  },

  // Register Paramedic
  registerParamedic: async (paramedicData) => {
    return api.post('/auth/register/paramedic', paramedicData);
  },

  // Get current authenticated user
  getMe: async () => {
    return api.get('/auth/me');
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
