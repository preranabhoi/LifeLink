import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  ShieldAlert,
  Droplet,
  AlertTriangle,
  Heart,
  Pill,
  ClipboardList,
  FileText,
  Phone,
  Lock,
  ChevronRight,
  Info,
  RotateCcw,
  Stethoscope,
  Ambulance,
  LogOut,
  Loader2,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import { useAuth } from '../context/AuthContext';
import { qrService } from '../services/qrService';

export const EmergencyAccessPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    currentRole,
    currentUser,
    loading: authLoading,
    logout,
  } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resolvedData, setResolvedData] = useState(null);

  const fetchRecord = async () => {
    if (!token) {
      setErrorMsg('No emergency QR token provided in URL.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await qrService.resolveQR(token);
      if (res?.success && res.data) {
        setResolvedData(res.data);
      } else {
        throw new Error(res?.message || 'Failed to resolve emergency patient record.');
      }
    } catch (err) {
      setErrorMsg(
        err.message ||
          'Access denied or invalid emergency QR token. Please verify authorization.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && (currentRole === 'doctor' || currentRole === 'paramedic' || currentRole === 'admin')) {
      if (currentRole === 'doctor' && currentUser?.doctorVerificationStatus === 'pending') {
        return;
      }
      fetchRecord();
    }
  }, [token, isAuthenticated, currentRole, currentUser?.doctorVerificationStatus]);

  // Case 1: Session loading
  if (authLoading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-lifelink-600" />
        <p className="text-xs font-semibold text-slate-500">
          Verifying security credentials...
        </p>
      </div>
    );
  }

  // Case 2: Unauthenticated Visitor (Phone Native Camera Scan)
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-5">
        <Card className="p-6 border-2 border-lifelink-200 text-center space-y-4 shadow-md bg-white">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-sky-600 via-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-teal-700/20">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-lifelink-800 bg-lifelink-50 px-2.5 py-1 rounded-full border border-lifelink-200">
              Emergency Scan Detected
            </span>
            <h1 className="text-lg font-extrabold text-slate-900 mt-2">
              LifeLink Emergency Medical Access
            </h1>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              You scanned a patient's emergency medical QR code. To safeguard sensitive personal health information, access is restricted to verified healthcare professionals.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={() => navigate(`/login?role=doctor&redirect=/emergency/${token}`)}
              className="flex items-center justify-center gap-2 bg-lifelink-600 hover:bg-lifelink-700"
            >
              <Stethoscope className="w-4 h-4" />
              Sign In as Doctor
            </Button>

            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate(`/login?role=paramedic&redirect=/emergency/${token}`)}
              className="flex items-center justify-center gap-2 border-amber-300 text-amber-800 hover:bg-amber-50"
            >
              <Ambulance className="w-4 h-4 text-amber-600" />
              Sign In as Paramedic
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Case 3: Authenticated as Patient
  if (currentRole === 'patient') {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-4">
        <Card className="p-6 border-2 border-red-200 bg-red-50/40 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Access Restricted: Patient Account
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Patients cannot scan or view emergency records of other individuals. Please log in with a verified Doctor or Paramedic account.
            </p>
          </div>
          <div className="space-y-2 pt-2">
            <Button
              variant="outline"
              fullWidth
              onClick={() => {
                logout();
                navigate(`/login?role=doctor&redirect=/emergency/${token}`);
              }}
            >
              Sign In with Clinical Account
            </Button>
            <Button
              variant="ghost"
              fullWidth
              onClick={() => navigate('/patient-dashboard')}
            >
              Return to My Patient Dashboard
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Case 4: Pending Doctor
  if (currentRole === 'doctor' && currentUser?.doctorVerificationStatus === 'pending') {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-4">
        <Card className="p-6 border-2 border-amber-300 bg-amber-50/50 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Doctor Verification Pending
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Your doctor account is currently pending credential verification. Emergency records cannot be accessed until your medical registration is approved.
            </p>
          </div>
          <Button
            variant="outline"
            fullWidth
            onClick={() => navigate('/doctor-dashboard')}
          >
            Return to Doctor Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  // Case 5: Loading data from backend
  if (isLoading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-lifelink-600" />
        <p className="text-xs font-semibold text-slate-600">
          Retrieving verified patient record...
        </p>
      </div>
    );
  }

  // Case 6: Error resolving token
  if (errorMsg) {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-4">
        <Card className="p-6 border-2 border-red-200 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Emergency Access Denied
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              {errorMsg}
            </p>
          </div>
          <Button
            variant="outline"
            fullWidth
            onClick={() => navigate(currentRole === 'doctor' ? '/doctor-dashboard' : '/paramedic-scan')}
          >
            Return to Scanner
          </Button>
        </Card>
      </div>
    );
  }

  const patient = resolvedData?.patient;
  if (!patient) return null;

  const isDoctorView =
    resolvedData?.accessLevel === 'Full Doctor Access' ||
    resolvedData?.accessLevel === 'doctor_full_medical_access' ||
    currentRole === 'doctor' ||
    currentRole === 'admin';

  const allergiesList = Array.isArray(patient.allergies) && patient.allergies.length > 0
    ? patient.allergies.map((a) => (typeof a === 'string' ? a : a.allergen || a.name)).filter(Boolean).join(', ')
    : 'None recorded';

  const medicationsList = Array.isArray(patient.currentMedications) && patient.currentMedications.length > 0
    ? patient.currentMedications.map((m) => (typeof m === 'string' ? m : `${m.name || ''} ${m.dosage || ''}`.trim())).filter(Boolean)
    : [];

  const conditionsList = Array.isArray(patient.majorConditions) && patient.majorConditions.length > 0
    ? patient.majorConditions.join(', ')
    : Array.isArray(patient.medicalHistory) && patient.medicalHistory.length > 0
    ? patient.medicalHistory.join(', ')
    : 'None recorded';

  const emergencyContact = patient.emergencyContact || {};

  return (
    <div className="max-w-xl mx-auto space-y-3.5 pb-20 px-3 sm:px-0">
      {/* Top Blue Header Bar matching Image 3 Screen 1 (Doctor) and Screen 3 (Paramedic) */}
      <PageHeader
        title={isDoctorView ? 'Patient Medical Information' : 'Limited Emergency Information'}
        backTo={isDoctorView ? '/doctor-dashboard' : '/paramedic-scan'}
      />

      {/* Patient Profile Card with Round Avatar matching Image 3 */}
      <Card className="p-4 border border-slate-200 bg-white">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-lifelink-600 text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-sm">
            <User className="w-7 h-7" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 truncate">
                {patient.fullName || 'Registered Patient'}
              </h2>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Verified
              </span>
            </div>
            <p className="text-xs font-mono font-bold text-slate-500 mt-0.5">
              LifeLink ID: {patient.lifeLinkId || 'N/A'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Age: {patient.age !== undefined && patient.age !== null ? `${patient.age} yrs` : 'Not specified'} • {patient.gender || 'Not specified'}
            </p>
          </div>
        </div>
      </Card>

      {/* SCREEN 1: DOCTOR COMPLETE MEDICAL INFORMATION VIEW */}
      {isDoctorView ? (
        <div className="space-y-2">
          {/* List items with Chevron matching Image 3 Screen 1 */}
          <Card className="divide-y divide-slate-100 border border-slate-200 bg-white overflow-hidden">
            {/* 1. Medical History */}
            <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Medical History</p>
                  <p className="text-xs text-slate-500">{conditionsList}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>

            {/* 2. Blood Group */}
            <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <Droplet className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Blood Group</p>
                  <p className="text-xs text-slate-500">{patient.bloodGroup || 'Not specified'}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>

            {/* 3. Allergies */}
            <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Allergies</p>
                  <p className="text-xs text-slate-500">{allergiesList}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>

            {/* 4. Current Medications */}
            <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Current Medications</p>
                  <p className="text-xs text-slate-500">
                    {medicationsList.length > 0
                      ? medicationsList.join(', ')
                      : 'None recorded'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>

            {/* 5. Surgical History */}
            <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Surgical History</p>
                  <p className="text-xs text-slate-500">
                    {Array.isArray(patient.surgicalHistory) && patient.surgicalHistory.length > 0
                      ? patient.surgicalHistory.join(', ')
                      : 'None reported'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>

            {/* 6. Lab Reports */}
            <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Lab Reports</p>
                  <p className="text-xs text-slate-500">No recent reports uploaded</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>

            {/* 7. Emergency Contact */}
            <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Emergency Contact</p>
                  <p className="text-xs text-slate-500">
                    {emergencyContact.name
                      ? `${emergencyContact.name} • ${emergencyContact.phone || 'No phone'}`
                      : 'None specified'}
                  </p>
                </div>
              </div>
              {emergencyContact.phone && (
                <a
                  href={`tel:${emergencyContact.phone}`}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700"
                >
                  Call
                </a>
              )}
            </div>
          </Card>

          {/* Doctor bottom notice matching Image 3 Screen 1 */}
          <div className="p-3.5 rounded-2xl bg-slate-100/90 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-600">
            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-[11px]">This is complete medical information. Accessed by verified doctors only.</span>
          </div>
        </div>
      ) : (
        /* SCREEN 3: PARAMEDIC LIMITED EMERGENCY VIEW */
        <div className="space-y-3">
          {/* Red Alert Banner matching Image 3 Screen 3 */}
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-center">
            <p className="text-xs font-extrabold tracking-wider text-red-700 uppercase">
              EMERGENCY INFORMATION ONLY
            </p>
          </div>

          <Card className="divide-y divide-slate-100 border border-slate-200 bg-white">
            {/* 1. Blood Group with big red badge matching Image 3 Screen 3 */}
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <Droplet className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-600">Blood Group</p>
                  <p className="text-xs font-bold text-slate-900">{patient.bloodGroup || 'Not specified'}</p>
                </div>
              </div>
              <span className="w-8 h-8 rounded-lg bg-red-600 text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
                {patient.bloodGroupShort || patient.bloodGroup?.substring(0, 2) || '—'}
              </span>
            </div>

            {/* 2. Critical Allergies */}
            <div className="p-3.5 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Critical Allergies</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {allergiesList}
                </p>
              </div>
            </div>

            {/* 3. Major Conditions */}
            <div className="p-3.5 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                <Heart className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Major Conditions</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {conditionsList}
                </p>
              </div>
            </div>

            {/* 4. Current Medications (Critical) */}
            <div className="p-3.5 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 mt-0.5">
                <Pill className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Current Medications (Critical)</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {medicationsList.length > 0
                    ? medicationsList.join(', ')
                    : 'None recorded'}
                </p>
              </div>
            </div>

            {/* 5. Emergency Contact with Direct Call */}
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-600">Emergency Contact</p>
                  <p className="text-xs font-bold text-slate-900">
                    {emergencyContact.name || 'Not provided'}
                  </p>
                  {emergencyContact.phone && (
                    <p className="text-[11px] font-mono text-slate-600">
                      {emergencyContact.phone}
                    </p>
                  )}
                </div>
              </div>
              {emergencyContact.phone && (
                <a
                  href={`tel:${emergencyContact.phone}`}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call
                </a>
              )}
            </div>
          </Card>

          {/* Paramedic limitation banner matching Image 3 Screen 3 */}
          <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs text-sky-950">
            <Info className="w-4 h-4 text-lifelink-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              This is limited emergency information. Full medical history is available to verified doctors only.
            </p>
          </div>
        </div>
      )}

      {/* Return to Scanner */}
      <div className="pt-2">
        <Button
          variant="outline"
          fullWidth
          onClick={() => navigate(isDoctorView ? '/doctor-dashboard' : '/paramedic-scan')}
        >
          Return to Scanner Dashboard
        </Button>
      </div>
    </div>
  );
};

export default EmergencyAccessPage;
