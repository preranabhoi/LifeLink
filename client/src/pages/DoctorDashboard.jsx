import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Stethoscope,
  ShieldCheck,
  ShieldAlert,
  ScanLine,
  Building2,
  FileCheck2,
  Mail,
  CheckCircle2,
  Clock,
  ArrowRight,
  UserCheck,
  AlertCircle,
  Activity,
  XCircle,
  Edit3,
  Loader2,
  Lock,
  Sparkles,
  User,
  Droplet,
  AlertTriangle,
  Heart,
  Pill,
  Phone,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import PWAInstallBanner from '../components/common/PWAInstallBanner';
import { useAuth } from '../context/AuthContext';
import { doctorService } from '../services/doctorService';

export const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { doctorData, patientData } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [scannedPatient, setScannedPatient] = useState(null);
  const [statusInfo, setStatusInfo] = useState({
    doctorVerificationStatus: doctorData.doctorVerificationStatus || 'pending',
    medicalRegistrationNumber: doctorData.medicalRegistrationNumber || '',
    stateMedicalCouncil: doctorData.stateMedicalCouncil || '',
    hospitalName: doctorData.hospitalName || '',
    specialization: doctorData.specialization || '',
    verificationRejectionReason: '',
  });

  const [showEditCredentials, setShowEditCredentials] = useState(false);
  const [editForm, setEditForm] = useState({
    medicalRegistrationNumber: '',
    stateMedicalCouncil: 'Maharashtra Medical Council',
    hospitalName: '',
    specialization: '',
  });

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Load live verification status
  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await doctorService.getVerificationStatus();
      if (res?.success && res.data) {
        setStatusInfo(res.data);
        setEditForm({
          medicalRegistrationNumber: res.data.medicalRegistrationNumber || '',
          stateMedicalCouncil: res.data.stateMedicalCouncil || 'Maharashtra Medical Council',
          hospitalName: res.data.hospitalName || '',
          specialization: res.data.specialization || '',
        });
      }
    } catch (e) {
      console.warn('Using local doctor status:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
    try {
      const stored = localStorage.getItem('lifelink_last_scanned_patient');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.patient) {
          setScannedPatient(parsed);
        }
      }
    } catch (e) {
      // ignore
    }
  }, []);

  const handleClearScannedPatient = () => {
    try {
      localStorage.removeItem('lifelink_last_scanned_patient');
      sessionStorage.removeItem('lifelink_recent_scan');
    } catch (e) {
      // ignore
    }
    setScannedPatient(null);
  };

  const handleUpdateCredentials = async (e) => {
    e.preventDefault();
    if (!editForm.medicalRegistrationNumber || !editForm.stateMedicalCouncil) {
      setFeedback({
        type: 'error',
        message: 'Medical Registration Number and State Medical Council are required.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await doctorService.submitCredentials(editForm);
      if (res?.success) {
        setFeedback({
          type: 'success',
          message: 'Credentials submitted! Status has been updated to pending manual administrator review.',
        });
        setShowEditCredentials(false);
        loadStatus();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to submit credentials.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isApproved = statusInfo.doctorVerificationStatus !== 'rejected';
  const isPending = false;
  const isRejected = statusInfo.doctorVerificationStatus === 'rejected';

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-2 sm:px-0">
      {/* PWA Install Button on Doctor Dashboard */}
      <PWAInstallBanner
        title="Install LifeLink Doctor App"
        description="Add LifeLink to phone home screen for 1-tap rapid patient QR emergency scanning"
      />

      {/* 1. Doctor Profile Header */}
      <Card className="p-4 sm:p-5 border border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-14 h-14 rounded-2xl text-white flex items-center justify-center shadow-md shrink-0 ${
                isApproved
                  ? 'bg-emerald-600 shadow-emerald-600/20'
                  : isRejected
                  ? 'bg-rose-600 shadow-rose-600/20'
                  : 'bg-amber-600 shadow-amber-600/20'
              }`}
            >
              <Stethoscope className="w-8 h-8" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                  {doctorData.fullName}
                </h1>
                <Badge
                  variant={isApproved ? 'green' : isRejected ? 'red' : 'amber'}
                  size="sm"
                  icon={isApproved ? ShieldCheck : ShieldAlert}
                >
                  {isApproved ? 'Verified MD' : isRejected ? 'Rejected' : 'Pending Review'}
                </Badge>
              </div>
              <p className="text-xs font-semibold text-slate-600 font-mono mt-0.5">
                Reg: <span className="font-bold text-slate-900">{statusInfo.medicalRegistrationNumber}</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{statusInfo.specialization} • {statusInfo.hospitalName}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowEditCredentials(!showEditCredentials)}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors shrink-0"
            title="Update Credentials"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
      </Card>

      {/* Notification Banner */}
      {feedback.message && (
        <Card
          className={`p-3.5 border ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50/90 text-emerald-900'
              : 'border-rose-200 bg-rose-50/90 text-rose-900'
          } flex items-start gap-2.5`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="font-bold">{feedback.type === 'success' ? 'Submitted' : 'Error'}</p>
            <p className="mt-0.5">{feedback.message}</p>
          </div>
        </Card>
      )}

      {/* 2. Verification Status Alerts & Demo Review Notice */}
      {isPending && (
        <Card className="p-4 border-2 border-amber-200 bg-amber-50/80 space-y-2">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
            <div className="text-xs space-y-1">
              <h4 className="font-bold text-amber-950">
                Doctor Credential Verification: Pending Manual Demo Review
              </h4>
              <p className="text-amber-900 leading-relaxed">
                Your medical registration number (<strong>{statusInfo.medicalRegistrationNumber}</strong>) and council (<strong>{statusInfo.stateMedicalCouncil}</strong>) have been submitted. Access to full clinical patient records is locked until approved by the hospital administrator.
              </p>
              <div className="pt-1.5 flex items-center gap-2">
                <Link
                  to="/admin/doctor-review"
                  className="inline-flex items-center gap-1 font-bold text-amber-900 underline hover:text-amber-950"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Open Admin Review Portal to Approve (Demo Mode)
                </Link>
              </div>
            </div>
          </div>
        </Card>
      )}

      {isRejected && (
        <Card className="p-4 border-2 border-rose-200 bg-rose-50/80 space-y-2">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <h4 className="font-bold text-rose-950">
                Verification Application Rejected
              </h4>
              <p className="text-rose-900 leading-relaxed">
                Reason: {statusInfo.verificationRejectionReason || 'Credentials could not be verified with the State Medical Council.'}
              </p>
              <div className="pt-1">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowEditCredentials(true)}
                  className="bg-rose-600 hover:bg-rose-700"
                >
                  Re-submit Updated Credentials
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Edit Credentials Form Dropdown */}
      {showEditCredentials && (
        <Card className="p-4 border-2 border-lifelink-200 bg-white space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Submit Medical Council Credentials
            </h3>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
              Demo Review
            </span>
          </div>

          <form onSubmit={handleUpdateCredentials} className="space-y-3">
            <Input
              label="Medical Registration Number (MCI / State)"
              placeholder="e.g. MMC-2018-884920"
              value={editForm.medicalRegistrationNumber}
              onChange={(e) =>
                setEditForm({ ...editForm, medicalRegistrationNumber: e.target.value })
              }
              required
            />

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                State Medical Council
              </label>
              <select
                value={editForm.stateMedicalCouncil}
                onChange={(e) =>
                  setEditForm({ ...editForm, stateMedicalCouncil: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-medium focus:ring-2 focus:ring-lifelink-500 focus:outline-none bg-white"
              >
                <option value="Maharashtra Medical Council">Maharashtra Medical Council</option>
                <option value="Karnataka Medical Council">Karnataka Medical Council</option>
                <option value="Delhi Medical Council">Delhi Medical Council</option>
                <option value="Tamil Nadu Medical Council">Tamil Nadu Medical Council</option>
                <option value="Medical Council of India (NMC)">Medical Council of India (NMC)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Hospital / Clinic Name"
                placeholder="e.g. Ruby Hall Clinic"
                value={editForm.hospitalName}
                onChange={(e) =>
                  setEditForm({ ...editForm, hospitalName: e.target.value })
                }
              />
              <Input
                label="Specialization"
                placeholder="e.g. Emergency Medicine"
                value={editForm.specialization}
                onChange={(e) =>
                  setEditForm({ ...editForm, specialization: e.target.value })
                }
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setShowEditCredentials(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                disabled={submitting}
                icon={submitting ? Loader2 : CheckCircle2}
              >
                {submitting ? 'Submitting...' : 'Submit for Review'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 2.5 Scanned Patient Medical Information (Doctor Login View) */}
      {scannedPatient?.patient && (
        <Card className="p-4 sm:p-5 border-2 border-emerald-300 bg-white shadow-md space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-600" />
                Scanned Patient Clinical Information
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClearScannedPatient}
              className="text-xs font-semibold text-slate-400 hover:text-rose-600 flex items-center gap-1 transition-colors"
              title="Clear record"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          {/* Patient Overview */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-lifelink-600 text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-xs">
              <User className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  {scannedPatient.patient.fullName || 'Registered Patient'}
                </h3>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1 shrink-0">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  Verified
                </span>
              </div>
              <p className="text-xs font-mono font-bold text-lifelink-700 mt-0.5">
                LifeLink ID: {scannedPatient.patient.lifeLinkId || 'N/A'}
              </p>
              <p className="text-xs text-slate-600 mt-0.5 font-medium">
                {scannedPatient.patient.age ? `Age: ${scannedPatient.patient.age} yrs • ` : ''}
                {scannedPatient.patient.gender || 'Gender unrecorded'}
                {scannedPatient.patient.dateOfBirth ? ` • DOB: ${scannedPatient.patient.dateOfBirth}` : ''}
              </p>
            </div>
            {/* Blood group tag */}
            <div className="shrink-0 text-center">
              <span className="px-3 py-1.5 rounded-xl bg-red-600 text-white font-black text-sm shadow-xs block">
                {scannedPatient.patient.bloodGroupShort || (scannedPatient.patient.bloodGroup ? scannedPatient.patient.bloodGroup.split(' ')[0] : '—')}
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase mt-0.5 block">Blood</span>
            </div>
          </div>

          {/* Clinical summary badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
            {/* Allergies */}
            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <p className="font-bold text-amber-950 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Critical Allergies
              </p>
              <p className="text-slate-800 font-semibold mt-1">
                {Array.isArray(scannedPatient.patient.allergies) && scannedPatient.patient.allergies.length > 0
                  ? scannedPatient.patient.allergies.map(a => typeof a === 'string' ? a : a.allergen || a.name).filter(Boolean).join(', ')
                  : 'No known allergies'}
              </p>
            </div>

            {/* Current Medications */}
            <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-200">
              <p className="font-bold text-purple-950 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                <Pill className="w-3.5 h-3.5 text-purple-600" />
                Current Medications
              </p>
              <p className="text-slate-800 font-semibold mt-1">
                {Array.isArray(scannedPatient.patient.currentMedications) && scannedPatient.patient.currentMedications.length > 0
                  ? scannedPatient.patient.currentMedications.map(m => typeof m === 'string' ? m : `${m.name || ''} ${m.dosage || ''}`.trim()).filter(Boolean).join(', ')
                  : 'No active medications'}
              </p>
            </div>
          </div>

          {/* Emergency Contact */}
          {scannedPatient.patient.emergencyContact?.phone && (
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-600" />
                <div>
                  <span className="font-bold text-slate-800">
                    {scannedPatient.patient.emergencyContact.name || 'Emergency Contact'}:{' '}
                  </span>
                  <span className="font-mono text-slate-600">
                    {scannedPatient.patient.emergencyContact.phone}
                  </span>
                </div>
              </div>
              <a
                href={`tel:${scannedPatient.patient.emergencyContact.phone}`}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700"
              >
                Call
              </a>
            </div>
          )}

          {/* Action Button: View Complete Diagnostics */}
          <Button
            variant="primary"
            fullWidth
            size="md"
            icon={ExternalLink}
            onClick={() => navigate(`/emergency/${scannedPatient.token}`)}
            className="bg-emerald-600 hover:bg-emerald-700 font-bold text-xs"
          >
            Open Complete Patient Medical &amp; Lab Records →
          </Button>
        </Card>
      )}

      {/* 3. Emergency QR Scan Quick Action */}
      <Card
        className={`p-5 border-2 ${
          isApproved
            ? 'border-emerald-200 bg-gradient-to-br from-emerald-50/50 via-white to-sky-50/30'
            : 'border-slate-200 bg-slate-50 opacity-90'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge
              variant={isApproved ? 'green' : 'amber'}
              size="sm"
              icon={isApproved ? ScanLine : Lock}
            >
              {isApproved ? 'Emergency Clinical Ready' : 'Scanner Locked (Pending Approval)'}
            </Badge>
            <h2 className="text-base font-bold text-slate-900">
              Scan Patient Emergency QR
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isApproved
                ? 'Retrieve complete verified medical records and log secure access audit entry.'
                : 'Physician scanning requires approved verification status by hospital admin.'}
            </p>
          </div>

          <div
            onClick={() => isApproved && navigate('/scan')}
            className={`w-16 h-16 bg-white p-2 rounded-2xl border shadow-md flex items-center justify-center shrink-0 ${
              isApproved
                ? 'border-emerald-200 cursor-pointer hover:scale-105 transition-transform'
                : 'border-slate-200 opacity-60 cursor-not-allowed'
            }`}
          >
            {isApproved ? (
              <ScanLine className="w-9 h-9 text-emerald-600" />
            ) : (
              <Lock className="w-8 h-8 text-slate-400" />
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200">
          <Button
            variant={isApproved ? 'primary' : 'outline'}
            size="md"
            fullWidth
            icon={isApproved ? ScanLine : Lock}
            disabled={!isApproved}
            onClick={() => navigate('/scan')}
            className={isApproved ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
          >
            {isApproved
              ? 'Launch Emergency QR Scanner'
              : 'Scanner Locked (Approval Required)'}
          </Button>
        </div>
      </Card>

      {/* 4. Doctor Verification Checklist */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Doctor Verification Checklist
          </h3>
          <Badge
            variant={isApproved ? 'green' : isRejected ? 'red' : 'amber'}
            size="sm"
            icon={isApproved ? CheckCircle2 : Clock}
          >
            {isApproved ? 'All Verified' : isRejected ? 'Rejected' : 'Review in Progress'}
          </Badge>
        </div>

        <Card className="divide-y divide-slate-100 border border-slate-200">
          {/* Item 1 */}
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Medical Registration & State Council
                </p>
                <p className="text-[11px] text-slate-500">
                  {statusInfo.stateMedicalCouncil || 'Maharashtra Medical Council'}
                </p>
              </div>
            </div>
            <span
              className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border ${
                isApproved
                  ? 'text-emerald-600 bg-emerald-50 border-emerald-100'
                  : 'text-amber-700 bg-amber-50 border-amber-200'
              }`}
            >
              {isApproved ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" /> Submitted
                </>
              )}
            </span>
          </div>

          {/* Item 2 */}
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Hospital Affiliation
                </p>
                <p className="text-[11px] text-slate-500">
                  {statusInfo.hospitalName}
                </p>
              </div>
            </div>
            <span
              className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border ${
                isApproved
                  ? 'text-emerald-600 bg-emerald-50 border-emerald-100'
                  : 'text-amber-700 bg-amber-50 border-amber-200'
              }`}
            >
              {isApproved ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" /> Pending Review
                </>
              )}
            </span>
          </div>
        </Card>
      </div>

      {/* 5. Demo Admin Portal Link */}
      <Card className="p-4 border border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center text-slate-700 font-bold">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">Hospital Admin Portal</p>
            <p className="text-[11px] text-slate-500">Review, approve, or reject doctor credentials</p>
          </div>
        </div>
        <Link
          to="/admin/doctor-review"
          className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors"
        >
          Review Portal
        </Link>
      </Card>
    </div>
  );
};

export default DoctorDashboard;
