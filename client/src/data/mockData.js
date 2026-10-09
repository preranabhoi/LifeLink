/**
 * LifeLink Mock Data
 * Realistic test data matching the LifeLink UI reference designs.
 * NOTE: All data here is purely simulated for UI demonstration purposes.
 * No real Aadhaar or personal patient info is used.
 */

export const MOCK_PATIENT = {
  id: 'patient_001',
  fullName: 'Vaishnavi Kale',
  lifeLinkId: 'LK987654321',
  role: 'patient',
  gender: 'Female',
  age: 26,
  dateOfBirth: '1998-06-12',
  mobileNumber: '+91 98765 43210',
  email: 'vaishnavikale@gmail.com',
  identityVerificationStatus: 'demo_verified',
  isOfficialAadhaarVerified: false,
  verificationMethod: 'Demo Simulation (Not verified by UIDAI)',
  verificationDate: '2025-08-01',
  
  // Medical Information
  medicalProfile: {
    bloodGroup: 'B+ Positive',
    bloodGroupShort: 'B+',
    allergies: ['Penicillin', 'Sulfa Drugs'],
    medicalHistory: ['Asthma', 'Hypothyroidism'],
    currentMedications: ['Thyronorm 50mcg (Daily)', 'Ventolin Inhaler (As needed)'],
    surgicalHistory: ['Appendectomy (2018)'],
    labReports: [
      { id: 'lr_1', name: 'Thyroid Function Panel (T3, T4, TSH)', date: '15 Jul 2025', hospital: 'City Care Lab', status: 'Normal' },
      { id: 'lr_2', name: 'Complete Blood Count (CBC)', date: '10 May 2025', hospital: 'Metro Diagnostic', status: 'Normal' }
    ],
    emergencyContact: {
      name: 'Kale Family',
      relationship: 'Immediate Family / Parents',
      phone: '+91 98765 43210',
      alternatePhone: '+91 98220 11223'
    },
    fundingContact: {
      provider: 'Star Health & Allied Insurance',
      policyNumber: 'SH-8849204-EXP26',
      coverageType: 'Comprehensive Health Cover',
      tpaHelpdesk: '1800-425-2255',
      emergencyFundingApproved: true
    }
  },

  // Audit trail of who accessed this patient's QR
  auditTrail: [
    {
      id: 'aud_1',
      accessorName: 'Dr. Amit Deshmukh',
      accessorRole: 'MD (Emergency Medicine)',
      organization: 'City Care Hospital',
      location: 'Mumbai, India',
      timestamp: '10 Aug 2025, 09:47 AM',
      accessType: 'ACCESS GRANTED',
      accessLevel: 'Full Doctor Access',
      reason: 'Emergency ER Admission'
    },
    {
      id: 'aud_2',
      accessorName: 'Dr. Amit Deshmukh',
      accessorRole: 'MD (Emergency Medicine)',
      organization: 'City Care Hospital',
      location: 'Mumbai, India',
      timestamp: '10 Aug 2025, 09:15 AM',
      accessType: 'ACCESS GRANTED',
      accessLevel: 'Full Doctor Access',
      reason: 'Triage Evaluation'
    },
    {
      id: 'aud_3',
      accessorName: 'Paramedic - Rohit Patil',
      accessorRole: 'LifeLink Paramedic',
      organization: 'Ambulance Unit #4',
      location: 'Pune, India',
      timestamp: '10 Aug 2025, 08:32 AM',
      accessType: 'LIMITED ACCESS',
      accessLevel: 'Paramedic Emergency Summary',
      reason: 'First Responder Roadside Emergency'
    },
    {
      id: 'aud_4',
      accessorName: 'Dr. Neha Sharma',
      accessorRole: 'MBBS, MD (General Medicine)',
      organization: 'Apex Hospital',
      location: 'Mumbai, India',
      timestamp: '09 Aug 2025, 02:45 PM',
      accessType: 'ACCESS GRANTED',
      accessLevel: 'Full Doctor Access',
      reason: 'Routine Outpatient Follow-up'
    },
    {
      id: 'aud_5',
      accessorName: 'Dr. Rajiv Mehta',
      accessorRole: 'MD (Cardiology)',
      organization: 'Metro Heart Institute',
      location: 'Nashik, India',
      timestamp: '08 Aug 2025, 11:20 AM',
      accessType: 'ACCESS GRANTED',
      accessLevel: 'Full Doctor Access',
      reason: 'Cardio Consultation'
    }
  ]
};

export const MOCK_DOCTOR = {
  id: 'doctor_001',
  fullName: 'Dr. Amit Deshmukh',
  role: 'doctor',
  medicalRegistrationNumber: 'MCV123456',
  specialization: 'Emergency Medicine',
  hospitalName: 'City Care Hospital',
  email: 'amit.deshmukh@gmail.com',
  mobileNumber: '+91 98765 43210',
  isVerified: true,
  verificationChecklist: {
    medicalRegistration: { label: 'Medical Registration', status: 'Verified', verifiedAt: '01 Aug 2025' },
    governmentIdProof: { label: 'Government ID Proof', status: 'Verified', verifiedAt: '01 Aug 2025' },
    professionalEmail: { label: 'Professional Email', status: 'Verified', verifiedAt: '01 Aug 2025' },
    workplaceVerification: { label: 'Workplace Verification', status: 'Verified', verifiedAt: '02 Aug 2025' }
  }
};

export const MOCK_PARAMEDIC = {
  id: 'paramedic_001',
  fullName: 'Rohit Patil',
  role: 'paramedic',
  badgeNumber: 'EMS-MH-9481',
  organization: 'LifeLink Emergency Response Unit #4',
  baseCity: 'Pune, Maharashtra',
  mobileNumber: '+91 98765 43210',
  isVerified: true,
  accessPrivileges: 'Limited Emergency Information (Allergies, Blood Group, Critical Conditions, Emergency Contacts)'
};
