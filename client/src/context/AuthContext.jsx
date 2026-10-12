import React, { createContext, useContext, useState, useEffect } from 'react';
import { EMPTY_PATIENT, MOCK_DOCTOR, MOCK_PARAMEDIC } from '../data/mockData';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Current active role: 'patient' | 'doctor' | 'paramedic' | 'admin'
  const [currentRole, setCurrentRole] = useState(() => {
    return localStorage.getItem('lifelink_active_role') || 'patient';
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('lifelink_token') || null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return (
      localStorage.getItem('lifelink_is_authenticated') === 'true' ||
      Boolean(localStorage.getItem('lifelink_token'))
    );
  });

  const [patientData, setPatientData] = useState(() => {
    const saved = localStorage.getItem('lifelink_patient_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const hasToken = Boolean(localStorage.getItem('lifelink_token'));
        if (!hasToken || !parsed?.id) {
          localStorage.removeItem('lifelink_patient_data');
          return EMPTY_PATIENT;
        }
        return parsed;
      } catch (e) {
        return EMPTY_PATIENT;
      }
    }
    return EMPTY_PATIENT;
  });

  const [doctorData, setDoctorData] = useState(MOCK_DOCTOR);
  const [paramedicData, setParamedicData] = useState(MOCK_PARAMEDIC);
  const [loading, setLoading] = useState(false);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('lifelink_active_role', currentRole);
  }, [currentRole]);

  useEffect(() => {
    if (patientData && patientData.fullName) {
      localStorage.setItem('lifelink_patient_data', JSON.stringify(patientData));
    }
  }, [patientData]);

  // Real or Simulated Login handler
  const login = async (role = 'patient', credentials = null) => {
    setLoading(true);

    // If explicit login credentials provided, attempt backend API login
    if (credentials?.identifier && credentials?.password) {
      try {
        const res = await authService.login(credentials.identifier, credentials.password);
        if (res?.success && res.data?.token) {
          const user = res.data.user;
          const authToken = res.data.token;

          setToken(authToken);
          localStorage.setItem('lifelink_token', authToken);
          setCurrentRole(user.role);
          setIsAuthenticated(true);
          localStorage.setItem('lifelink_is_authenticated', 'true');

          if (user.role === 'doctor') setDoctorData({ ...MOCK_DOCTOR, ...user });
          if (user.role === 'paramedic') setParamedicData({ ...MOCK_PARAMEDIC, ...user });
          if (user.role === 'patient') setPatientData({ ...EMPTY_PATIENT, ...user });

          setLoading(false);
          return { success: true, user };
        }
      } catch (err) {
        // If live login failed due to invalid credentials, report error
        setLoading(false);
        throw err;
      }
    }

    // Demo/Simulated Persona Login (Fast testing mode)
    setCurrentRole(role);
    setIsAuthenticated(true);
    localStorage.setItem('lifelink_is_authenticated', 'true');
    if (role === 'patient' && !patientData.fullName) {
      setPatientData({
        ...EMPTY_PATIENT,
        fullName: 'Demo Patient',
        lifeLinkId: 'LK-DEMO-001',
      });
    }
    setLoading(false);
    return { success: true, role };
  };

  // Switch role helper
  const switchRole = (role) => {
    setCurrentRole(role);
    setIsAuthenticated(true);
    localStorage.setItem('lifelink_is_authenticated', 'true');
  };

  // Logout handler
  const logout = () => {
    setToken(null);
    setIsAuthenticated(false);
    setPatientData(EMPTY_PATIENT);
    localStorage.removeItem('lifelink_token');
    localStorage.removeItem('lifelink_patient_data');
    localStorage.removeItem('lifelink_lock_notification_pref');
    localStorage.setItem('lifelink_is_authenticated', 'false');
  };

  // Update patient medical profile
  const updateMedicalProfile = async (updatedProfile) => {
    setPatientData((prev) => ({
      ...prev,
      medicalProfile: {
        ...prev.medicalProfile,
        ...updatedProfile,
      },
    }));

    // If authenticated with live token, also sync to backend
    if (token) {
      try {
        await authService.updatePatientMedicalProfile(updatedProfile);
      } catch (err) {
        console.warn('Backend sync failed, saved locally:', err.message);
      }
    }
  };

  // Log an emergency access into patient audit trail
  const logAuditAccess = (accessorName, accessorRole, accessType = 'ACCESS GRANTED') => {
    const newEntry = {
      id: `aud_${Date.now()}`,
      accessorName,
      accessorRole,
      organization: 'Emergency Response Unit',
      location: 'Local Emergency Center',
      timestamp: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      accessType,
      accessLevel: accessorRole.toLowerCase().includes('doctor')
        ? 'Full Doctor Access'
        : 'Paramedic Emergency Summary',
      reason: 'QR Emergency Scan Verification',
    };

    setPatientData((prev) => ({
      ...prev,
      auditTrail: [newEntry, ...(prev.auditTrail || [])],
    }));
  };

  // Update identity verification status
  const updateIdentityVerificationStatus = (newStatus = 'demo_verified') => {
    const updated = {
      identityVerificationStatus: newStatus,
      isOfficialAadhaarVerified: false,
      identityVerificationDisclaimer: 'Demo verification only — not verified by UIDAI.',
      demoVerificationCompletedAt: new Date().toISOString(),
    };

    setPatientData((prev) => ({ ...prev, ...updated }));
    if (currentRole === 'doctor') {
      setDoctorData((prev) => ({ ...prev, ...updated }));
    } else if (currentRole === 'paramedic') {
      setParamedicData((prev) => ({ ...prev, ...updated }));
    }
  };

  // Get active user based on role
  const currentUser =
    currentRole === 'doctor'
      ? doctorData
      : currentRole === 'paramedic'
      ? paramedicData
      : patientData;

  return (
    <AuthContext.Provider
      value={{
        currentRole,
        currentUser,
        patientData,
        doctorData,
        paramedicData,
        isAuthenticated,
        token,
        loading,
        switchRole,
        login,
        logout,
        updateMedicalProfile,
        logAuditAccess,
        updateIdentityVerificationStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
