import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  ShieldCheck,
  ShieldAlert,
  Droplet,
  AlertTriangle,
  Heart,
  Pill,
  ClipboardList,
  Phone,
  Lock,
  ArrowLeft,
  RotateCcw,
  CheckCircle2,
  Stethoscope,
  Ambulance,
  Calendar,
  LogOut,
  User,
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
  const [lastRefreshedAt, setLastRefreshedAt] = useState(null);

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
        setLastRefreshedAt(new Date());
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
    // Only attempt fetch if authenticated and user is doctor or paramedic
    if (isAuthenticated && (currentRole === 'doctor' || currentRole === 'paramedic' || currentRole === 'admin')) {
      if (currentRole === 'doctor' && currentUser?.doctorVerificationStatus === 'pending') {
        // Pending doctor cannot access
        return;
      }
      fetchRecord();
    }
  }, [token, isAuthenticated, currentRole, currentUser?.doctorVerificationStatus]);

  // Case 1: Session loading
  if (authLoading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-600" />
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
        <Card className="p-6 border-2 border-teal-500/30 text-center space-y-4 shadow-md">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-sky-600 via-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-teal-700/20">
            <HeartPulse className="w-9 h-9" />
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
              Emergency Scan Detected
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-2">
              LifeLink Emergency Medical Access
            </h1>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              You scanned a patient's emergency medical QR code. To safeguard sensitive personal health information, access is restricted to verified healthcare professionals.
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs space-y-1.5 text-slate-700">
            <div className="flex items-center gap-1.5 font-bold text-slate-900">
              <Lock className="w-3.5 h-3.5 text-teal-600" />
              Role-Based Access Control (RBAC)
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Possession of a QR code alone does not grant access. Please sign in with an authorized Doctor or Paramedic account to view critical emergency information.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={() => navigate(`/login?role=doctor&redirect=/emergency/${token}`)}
              className="flex items-center justify-center gap-2"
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

  // Case 3: Authenticated as Patient (Patients cannot resolve other patients' emergency QRs)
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
              You are currently signed in as a Patient. Patients cannot scan or view emergency medical records of other individuals.
            </p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-red-100 text-xs text-slate-600 text-left">
            Please log out and sign in with a verified Doctor or Paramedic account to access this emergency record.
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
              Your doctor account is currently pending credential verification by a system administrator. In accordance with clinical governance, emergency records cannot be accessed until your license is approved.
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
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-600" />
        <p className="text-xs font-semibold text-slate-600">
          Retrieving verified patient record from LifeLink secure storage...
        </p>
      </div>
    );
  }

  // Case 6: Error resolving token (expired, revoked, invalid)
  if (errorMsg) {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-4">
        <Card className="p-6 border-2 border-red-200 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Emergency Access Denied
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              {errorMsg}
            </p>
          </div>
          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={fetchRecord}
              className="flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Retry Resolution
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate(currentRole === 'doctor' ? '/doctor-dashboard' : '/paramedic-scan')}
            >
              Return to Scanner
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const patient = resolvedData?.patient;
  if (!patient) return null;

  const isDoctorView = resolvedData?.accessLevel === 'doctor_full_medical_access';
  const allergies = patient.allergies || [];
  const medications = patient.currentMedications || [];
  const conditions = patient.majorConditions || patient.chronicConditions || [];
  const medicalHistory = patient.medicalHistory || [];
  const emergencyContact = patient.emergencyContact || {};

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-3 sm:px-0">
      {/* Top Header & Actions */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => navigate(currentRole === 'doctor' ? '/doctor-dashboard' : '/paramedic-scan')}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Scanner
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchRecord}
            className="flex items-center gap-1 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-lg border border-teal-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/welcome');
            }}
            className="flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-red-600 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Patient Identification Header Card */}
      <Card className="p-4 border-2 border-teal-500/40 bg-gradient-to-r from-teal-50/50 to-sky-50/50 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {patient.fullName || 'Registered Patient'}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-600 mt-0.5 font-medium">
                <span>ID: {patient.lifeLinkId || 'LK-EMERGENCY'}</span>
                {patient.gender && <span>• {patient.gender}</span>}
                {patient.age && <span>• {patient.age} yrs</span>}
              </div>
            </div>
          </div>
          <Badge
            variant={isDoctorView ? 'blue' : 'amber'}
            size="sm"
            icon={isDoctorView ? Stethoscope : Ambulance}
          >
            {isDoctorView ? 'Physician View' : 'Paramedic Triage'}
          </Badge>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200/60">
          <span>Security Audit: Access logged in server database</span>
          {lastRefreshedAt && (
            <span>Updated: {lastRefreshedAt.toLocaleTimeString()}</span>
          )}
        </div>
      </Card>

      {/* PRIORITY 1: Blood Group (Life-Critical) */}
      <Card className="p-4 border border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100">
              <Droplet className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Blood Group
              </span>
              <div className="text-xl font-black text-slate-900">
                {patient.bloodGroup && patient.bloodGroup !== 'Unknown'
                  ? patient.bloodGroup
                  : 'Unknown / Not Recorded'}
              </div>
            </div>
          </div>
          {patient.bloodGroup && patient.bloodGroup !== 'Unknown' ? (
            <Badge variant="red" size="md">
              Emergency Match
            </Badge>
          ) : (
            <Badge variant="slate" size="sm">
              Confirm in Lab
            </Badge>
          )}
        </div>
      </Card>

      {/* PRIORITY 2: Critical Allergies */}
      <Card className="p-4 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Allergies & Adverse Drug Reactions
            </h2>
          </div>
          <Badge
            variant={allergies.length > 0 ? 'red' : 'slate'}
            size="sm"
          >
            {allergies.length > 0
              ? `${allergies.length} Recorded`
              : 'None Recorded'}
          </Badge>
        </div>

        {allergies.length > 0 ? (
          <div className="space-y-2 pt-1">
            {allergies.map((allergy, index) => {
              const name = typeof allergy === 'string' ? allergy : allergy.allergen || allergy.name;
              const severity = typeof allergy === 'object' ? allergy.severity : 'High';
              return (
                <div
                  key={index}
                  className="p-2.5 bg-red-50/80 rounded-xl border border-red-200/80 flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-red-900">{name}</span>
                  <Badge variant="red" size="sm">
                    {severity} Severity
                  </Badge>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 italic">
            No allergies currently recorded in patient database. Verify clinically if patient is conscious.
          </div>
        )}
      </Card>

      {/* PRIORITY 3: Emergency Contact (One-Tap Direct Calling) */}
      <Card className="p-4 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Primary Emergency Contact
            </h2>
          </div>
          <Badge variant="green" size="sm">
            Instant Call
          </Badge>
        </div>

        {emergencyContact.phone ? (
          <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-xs text-slate-900">
                {emergencyContact.name || 'Emergency Contact'}
              </div>
              <div className="text-[11px] text-slate-600">
                {emergencyContact.relationship || 'Next of Kin'} • {emergencyContact.phone}
              </div>
            </div>
            <a
              href={`tel:${emergencyContact.phone}`}
              id="btn-call-emergency-contact"
              className="flex items-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
            >
              <Phone className="w-3.5 h-3.5" />
              Call Now
            </a>
          </div>
        ) : (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 italic">
            No emergency phone number recorded.
          </div>
        )}
      </Card>

      {/* PRIORITY 4: Current Medications */}
      <Card className="p-4 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pill className="w-4 h-4 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Current Medications
            </h2>
          </div>
          <Badge variant="slate" size="sm">
            {medications.length} Listed
          </Badge>
        </div>

        {medications.length > 0 ? (
          <div className="space-y-2">
            {medications.map((med, index) => {
              const name = typeof med === 'string' ? med : med.name;
              const dosage = typeof med === 'object' ? med.dosage : '';
              const freq = typeof med === 'object' ? med.frequency : '';
              return (
                <div
                  key={index}
                  className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between"
                >
                  <span className="font-bold text-slate-800">{name}</span>
                  <span className="text-slate-500 text-[11px]">
                    {[dosage, freq].filter(Boolean).join(' • ')}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 italic">
            No active medications recorded.
          </div>
        )}
      </Card>

      {/* PRIORITY 5: Chronic Conditions & Medical History */}
      <Card className="p-4 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-purple-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Chronic Conditions & Major History
            </h2>
          </div>
        </div>

        {conditions.length > 0 || medicalHistory.length > 0 ? (
          <div className="space-y-2">
            {[...conditions, ...medicalHistory].map((item, index) => {
              const text = typeof item === 'string' ? item : item.condition || item.notes;
              return (
                <div
                  key={index}
                  className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                >
                  {text}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 italic">
            No chronic medical conditions listed.
          </div>
        )}
      </Card>

      {/* Doctor-Only Section: Surgical History & Lab Reports */}
      {isDoctorView && (
        <Card className="p-4 border border-sky-200 bg-sky-50/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-sky-600" />
              <h2 className="text-sm font-bold text-sky-950">
                Surgical History & Clinical Diagnostic Details
              </h2>
            </div>
            <Badge variant="blue" size="sm">
              Physician Only
            </Badge>
          </div>

          {patient.surgicalHistory && patient.surgicalHistory.length > 0 ? (
            <div className="space-y-1.5">
              {patient.surgicalHistory.map((surg, idx) => (
                <div key={idx} className="p-2 bg-white rounded-lg border border-sky-100 text-xs text-slate-700">
                  {typeof surg === 'string' ? surg : `${surg.procedure} (${surg.year || 'Date not recorded'})`}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-2.5 bg-white rounded-lg border border-sky-100 text-xs text-slate-500 italic">
              No prior surgical history recorded.
            </div>
          )}
        </Card>
      )}

      {/* Navigation Return Button */}
      <div className="pt-2">
        <Button
          variant="outline"
          fullWidth
          onClick={() => navigate(currentRole === 'doctor' ? '/doctor-dashboard' : '/paramedic-scan')}
        >
          Return to Scanner Dashboard
        </Button>
      </div>
    </div>
  );
};

export default EmergencyAccessPage;
