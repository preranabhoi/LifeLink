import React, { createContext, useContext, useState, useEffect } from 'react';
import { MOCK_PATIENT, MOCK_DOCTOR, MOCK_PARAMEDIC } from '../data/mockData';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Current active role: 'patient' | 'doctor' | 'paramedic' | null
  const [currentRole, setCurrentRole] = useState(() => {
    return localStorage.getItem('lifelink_active_role') || 'patient';
  });

  const [patientData, setPatientData] = useState(() => {
    const saved = localStorage.getItem('lifelink_patient_data');
    return saved ? JSON.parse(saved) : MOCK_PATIENT;
  });

  const [doctorData, setDoctorData] = useState(MOCK_DOCTOR);
  const [paramedicData, setParamedicData] = useState(MOCK_PARAMEDIC);

  // Authentication simulation state
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('lifelink_is_authenticated') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('lifelink_active_role', currentRole);
  }, [currentRole]);

  useEffect(() => {
    localStorage.setItem('lifelink_patient_data', JSON.stringify(patientData));
  }, [patientData]);

  // Switch role helper
  const switchRole = (role) => {
    setCurrentRole(role);
    setIsAuthenticated(true);
    localStorage.setItem('lifelink_is_authenticated', 'true');
  };

  // Login handler
  const login = (role = 'patient') => {
    setCurrentRole(role);
    setIsAuthenticated(true);
    localStorage.setItem('lifelink_is_authenticated', 'true');
  };

  // Logout handler
  const logout = () => {
    setIsAuthenticated(false);
    localStorage.setItem('lifelink_is_authenticated', 'false');
  };

  // Update patient medical profile
  const updateMedicalProfile = (updatedProfile) => {
    setPatientData((prev) => ({
      ...prev,
      medicalProfile: {
        ...prev.medicalProfile,
        ...updatedProfile,
      },
    }));
  };

  // Log an emergency access into patient audit trail
  const logAuditAccess = (accessorName, accessorRole, accessType = 'ACCESS GRANTED') => {
    const newEntry = {
      id: `aud_${Date.now()}`,
      accessorName,
      accessorRole,
      organization: 'Emergency Response Demo',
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
        switchRole,
        login,
        logout,
        updateMedicalProfile,
        logAuditAccess,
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
