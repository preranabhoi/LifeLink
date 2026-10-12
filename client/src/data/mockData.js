/**
 * LifeLink Initial & Demonstration Schemas
 * Standard schemas for first-run and role demonstration.
 * Zero hardcoded personal health records or patient PII.
 */

export const EMPTY_PATIENT = {
  id: '',
  fullName: '',
  lifeLinkId: '',
  role: 'patient',
  gender: '',
  age: null,
  dateOfBirth: '',
  mobileNumber: '',
  email: '',
  identityVerificationStatus: 'not_started',
  isOfficialAadhaarVerified: false,
  verificationMethod: 'Pending Registration',
  verificationDate: null,
  
  // Medical Information starts completely empty for first-run
  medicalProfile: {
    bloodGroup: '',
    bloodGroupShort: '',
    allergies: [],
    medicalHistory: [],
    currentMedications: [],
    surgicalHistory: [],
    labReports: [],
    emergencyContact: {
      name: '',
      relationship: '',
      phone: '',
      alternatePhone: ''
    },
    fundingContact: {
      provider: '',
      policyNumber: '',
      coverageType: '',
      tpaHelpdesk: '',
      emergencyFundingApproved: false
    }
  },

  // Audit trail begins empty
  auditTrail: []
};

// Backwards compatibility alias
export const MOCK_PATIENT = EMPTY_PATIENT;

export const MOCK_DOCTOR = {
  id: 'doctor_demo_01',
  fullName: 'Dr. Amit Deshmukh',
  role: 'doctor',
  medicalRegistrationNumber: 'MMC-2019-04819',
  specialization: 'Emergency Medicine',
  hospitalName: 'City Care Hospital',
  email: 'amit.deshmukh@lifelink.demo',
  mobileNumber: '+91 98765 00001',
  isVerified: true,
  verificationChecklist: {
    medicalRegistration: { label: 'Medical Registration', status: 'Verified', verifiedAt: '01 Aug 2025' },
    governmentIdProof: { label: 'Government ID Proof', status: 'Verified', verifiedAt: '01 Aug 2025' },
    professionalEmail: { label: 'Professional Email', status: 'Verified', verifiedAt: '01 Aug 2025' },
    workplaceVerification: { label: 'Workplace Verification', status: 'Verified', verifiedAt: '02 Aug 2025' }
  }
};

export const MOCK_PARAMEDIC = {
  id: 'paramedic_demo_01',
  fullName: 'Rohit Patil',
  role: 'paramedic',
  badgeNumber: 'EMS-MH-9481',
  organization: 'LifeLink Emergency Response Unit #4',
  baseCity: 'Pune, Maharashtra',
  mobileNumber: '+91 98765 00002',
  isVerified: true,
  accessPrivileges: 'Limited Emergency Information (Allergies, Blood Group, Critical Conditions, Emergency Contacts)'
};
