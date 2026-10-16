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
  CreditCard,
  Loader2,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import PWAInstallBanner from '../components/common/PWAInstallBanner';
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

    let cleanToken = String(token).trim();
    if (cleanToken.includes('/emergency/')) {
      const parts = cleanToken.split('/emergency/');
      if (parts[1]) cleanToken = parts[1].split(/[?#]/)[0];
    }
    try {
      cleanToken = decodeURIComponent(cleanToken);
    } catch {
      // ignore
    }
    cleanToken = cleanToken.trim().replace(/\/+$/, '');

    setIsLoading(true);
    setErrorMsg('');

    try {
      const activeRole = localStorage.getItem('lifelink_active_role') || currentRole || 'doctor';
      const res = await qrService.resolveQR(cleanToken, activeRole);
      if (res?.success && res.data) {
        setResolvedData(res.data);
        try {
          const scanItem = {
            token: cleanToken,
            patient: res.data.patient,
            medicalProfile: res.data.medicalProfile,
            accessLevel: res.data.accessLevel,
            timestamp: new Date().toISOString(),
          };
          localStorage.setItem('lifelink_last_scanned_patient', JSON.stringify(scanItem));
          sessionStorage.setItem(
            'lifelink_recent_scan',
            JSON.stringify({
              token: cleanToken,
              fullName: res.data.patient?.fullName || 'Registered Patient',
              lifeLinkId: res.data.patient?.lifeLinkId || '',
              bloodGroup: res.data.patient?.bloodGroup || res.data.medicalProfile?.bloodGroup || '',
              timestamp: new Date().toISOString(),
            })
          );
        } catch (e) {
          // ignore
        }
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
    if (isAuthenticated) {
      if (currentRole === 'doctor' && currentUser?.doctorVerificationStatus === 'rejected') {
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

  // Case 3: Authenticated as Patient (only if not yet resolved)
  if (currentRole === 'patient' && !resolvedData) {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-4">
        <Card className="p-6 border-2 border-amber-200 bg-white text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Stethoscope className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Doctor Authentication Required
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              You are currently signed in as a Patient. To view verified medical records, access as a Doctor or sign in with your medical licence credentials.
            </p>
          </div>
          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                localStorage.setItem('lifelink_active_role', 'doctor');
                fetchRecord();
              }}
              className="bg-emerald-600 hover:bg-emerald-700 font-bold flex items-center justify-center gap-2"
            >
              <Stethoscope className="w-4 h-4" />
              Switch to Doctor Mode &amp; Decrypt Record
            </Button>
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

  // Case 4: Rejected Doctor
  if (currentRole === 'doctor' && currentUser?.doctorVerificationStatus === 'rejected') {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-4">
        <Card className="p-6 border-2 border-rose-300 bg-rose-50/50 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Doctor Verification Rejected
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Your doctor account credentials could not be verified. Emergency records cannot be accessed.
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
          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                localStorage.setItem('lifelink_active_role', 'doctor');
                fetchRecord();
              }}
              className="bg-emerald-600 hover:bg-emerald-700 font-bold flex items-center justify-center gap-2"
            >
              <Stethoscope className="w-4 h-4" />
              Access Record in Doctor Mode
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

  const patient = resolvedData?.patient || {};
  const med = resolvedData?.medicalProfile || {};
  if (!resolvedData) return null;

  const isDoctorView =
    resolvedData?.accessLevel === 'Full Doctor Access' ||
    resolvedData?.accessLevel?.includes('Doctor') ||
    currentRole === 'doctor' ||
    currentRole === 'admin';

  // Merge allergies
  const rawAllergies = patient.allergies || med.allergies || [];
  const allergiesList = Array.isArray(rawAllergies) && rawAllergies.length > 0
    ? rawAllergies.map((a) => (typeof a === 'string' ? a : a.allergen || a.name)).filter(Boolean)
    : [];

  // Merge medications
  const rawMeds = patient.currentMedications || med.currentMedications || [];
  const medicationsList = Array.isArray(rawMeds) && rawMeds.length > 0
    ? rawMeds.map((m) => (typeof m === 'string' ? m : `${m.name || ''} ${m.dosage || ''}`.trim())).filter(Boolean)
    : [];

  // Merge conditions / medical history
  const rawConditions = patient.majorConditions || med.majorConditions || patient.medicalHistory || med.medicalHistory || [];
  const conditionsList = Array.isArray(rawConditions) && rawConditions.length > 0
    ? rawConditions.map((c) => (typeof c === 'string' ? c : c.name || c.condition)).filter(Boolean)
    : [];

  // Merge surgical history
  const rawSurgeries = patient.surgicalHistory || med.surgicalHistory || [];
  const surgeriesList = Array.isArray(rawSurgeries) && rawSurgeries.length > 0
    ? rawSurgeries.map((s) => (typeof s === 'string' ? s : s.procedure || s.name)).filter(Boolean)
    : [];

  // Merge lab reports
  const labReportsList = Array.isArray(patient.labReports || med.labReports)
    ? (patient.labReports || med.labReports)
    : [];

  // Emergency contact & insurance
  const emergencyContact = patient.emergencyContact || med.emergencyContact || {};
  const fundingContact = patient.fundingContact || med.fundingContact || {};

  // Age calculation
  const getAgeStr = (dob, age) => {
    if (age !== undefined && age !== null && age !== '') return `${age} yrs`;
    if (!dob) return '';
    try {
      const birth = new Date(dob);
      if (isNaN(birth.getTime())) return '';
      const ageDiffMs = Date.now() - birth.getTime();
      const ageDate = new Date(ageDiffMs);
      const calculated = Math.abs(ageDate.getUTCFullYear() - 1970);
      return `${calculated} yrs`;
    } catch {
      return '';
    }
  };
  const ageDisplay = getAgeStr(patient.dateOfBirth, patient.age);

  return (
    <div className="max-w-xl mx-auto space-y-3.5 pb-20 px-3 sm:px-0">
      {/* Top Blue Header Bar */}
      <PageHeader
        title={isDoctorView ? 'Patient Medical Information' : 'Limited Emergency Information'}
        backTo={isDoctorView ? '/doctor-dashboard' : '/paramedic-scan'}
      />

      {/* PWA Install Button on Doctor & Responder Emergency Access View */}
      <PWAInstallBanner
        title="Install LifeLink PWA App"
        description="Add LifeLink to home screen for 1-tap offline emergency scanning"
      />

      {/* Patient Profile Card with Round Avatar */}
      <Card className="p-4 border border-slate-200 bg-white shadow-sm">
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
                Verified Patient
              </span>
            </div>
            <p className="text-xs font-mono font-bold text-slate-500 mt-0.5">
              LifeLink ID: <span className="text-lifelink-700">{patient.lifeLinkId || 'N/A'}</span>
            </p>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              {ageDisplay ? `Age: ${ageDisplay} • ` : ''}
              {patient.gender ? `${patient.gender}` : 'Gender unrecorded'}
              {patient.dateOfBirth ? ` • DOB: ${patient.dateOfBirth}` : ''}
            </p>
          </div>
        </div>
      </Card>

      {/* SCREEN 1: DOCTOR COMPLETE MEDICAL INFORMATION VIEW */}
      {isDoctorView ? (
        <div className="space-y-3">
          <Card className="divide-y divide-slate-100 border border-slate-200 bg-white overflow-hidden shadow-sm">
            {/* 1. Blood Group */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <Droplet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Blood Group</p>
                  <p className="text-sm font-extrabold text-slate-900">{patient.bloodGroup || med.bloodGroup || 'Not specified'}</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-xl bg-red-600 text-white font-black text-sm shadow-xs">
                {patient.bloodGroupShort || med.bloodGroupShort || (patient.bloodGroup ? patient.bloodGroup.split(' ')[0] : '—')}
              </span>
            </div>

            {/* 2. Critical Allergies */}
            <div className="p-4 space-y-2 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Critical Allergies</p>
                  {allergiesList.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {allergiesList.map((allergy, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-bold bg-amber-50 text-amber-900 px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1 shadow-xs"
                        >
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          {allergy}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mt-0.5">No drug or environmental allergies recorded</p>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Medical History & Chronic Conditions */}
            <div className="p-4 space-y-2 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Heart className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Medical History &amp; Chronic Conditions</p>
                  {conditionsList.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {conditionsList.map((cond, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-bold bg-rose-50 text-rose-900 px-2.5 py-1 rounded-lg border border-rose-200"
                        >
                          {cond}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mt-0.5">No pre-existing chronic conditions reported</p>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Current Medications */}
            <div className="p-4 space-y-2 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Pill className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Current Active Medications</p>
                  {medicationsList.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {medicationsList.map((medItem, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-bold bg-purple-50 text-purple-900 px-2.5 py-1 rounded-lg border border-purple-200 flex items-center gap-1.5"
                        >
                          <Pill className="w-3.5 h-3.5 text-purple-600" />
                          {medItem}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mt-0.5">No active daily medications recorded</p>
                  )}
                </div>
              </div>
            </div>

            {/* 5. Surgical History */}
            <div className="p-4 space-y-2 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Past Surgical History</p>
                  {surgeriesList.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {surgeriesList.map((surg, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-bold bg-sky-50 text-sky-900 px-2.5 py-1 rounded-lg border border-sky-200"
                        >
                          {surg}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mt-0.5">No previous major surgeries reported</p>
                  )}
                </div>
              </div>
            </div>

            {/* 6. Lab Diagnostic Reports */}
            <div className="p-4 space-y-2.5 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Diagnostic Lab Reports</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {labReportsList.length > 0
                      ? `${labReportsList.length} diagnostic test(s) on file`
                      : 'No recent laboratory reports uploaded'}
                  </p>
                </div>
              </div>

              {labReportsList.length > 0 && (
                <div className="space-y-1.5 pl-12 pt-1">
                  {labReportsList.map((report, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{report.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {report.hospital || 'Diagnostics Center'} • {report.date || 'Recent'}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          report.status === 'Normal'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : report.status === 'Critical'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {report.status || 'Verified'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 7. Emergency Contact */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Primary Emergency Contact</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {emergencyContact.name || 'Not provided'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {emergencyContact.relationship || 'Emergency Contact'} • {emergencyContact.phone || 'No phone'}
                  </p>
                </div>
              </div>
              {emergencyContact.phone && (
                <a
                  href={`tel:${emergencyContact.phone}`}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 hover:bg-emerald-700 shadow-sm"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Now
                </a>
              )}
            </div>

            {/* 8. Medical Insurance & Funding */}
            {fundingContact?.provider && (
              <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Emergency Funding &amp; Insurance</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{fundingContact.provider}</p>
                    <p className="text-xs text-slate-500">
                      Policy: <span className="font-mono font-bold text-slate-700">{fundingContact.policyNumber || 'Active'}</span>
                    </p>
                  </div>
                </div>
                {fundingContact.tpaHelpdesk && (
                  <a
                    href={`tel:${fundingContact.tpaHelpdesk}`}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-xs border border-indigo-200 hover:bg-indigo-100"
                  >
                    TPA Desk
                  </a>
                )}
              </div>
            )}
          </Card>

          {/* Doctor Audit Confirmation Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-950">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-[11px] leading-relaxed">
              <strong>Authorized Physician Access</strong>: Full clinical patient record decrypted. Timestamp and doctor credentials logged to the immutable audit trail.
            </span>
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
