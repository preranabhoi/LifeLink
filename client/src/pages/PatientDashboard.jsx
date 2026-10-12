import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  QrCode,
  Heart,
  Droplet,
  AlertTriangle,
  Pill,
  ClipboardList,
  FileText,
  Phone,
  CreditCard,
  History,
  Lock,
  ChevronRight,
  Edit3,
  Smartphone,
  Loader2,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { patientService } from '../services/patientService';

export const PatientDashboard = () => {
  const navigate = useNavigate();
  const { patientData, updateMedicalProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [liveAuditTrail, setLiveAuditTrail] = useState([]);

  // Fetch latest saved profile & audit trail from backend on mount
  useEffect(() => {
    let isMounted = true;
    const fetchLatest = async () => {
      try {
        const [profileRes, auditRes] = await Promise.allSettled([
          patientService.getProfile(),
          patientService.getAuditTrail(),
        ]);

        if (isMounted && profileRes.status === 'fulfilled' && profileRes.value?.success && profileRes.value.data) {
          const user = profileRes.value.data.user || {};
          const med = profileRes.value.data.medicalProfile || {};
          if (med) {
            updateMedicalProfile({
              ...med,
              fullName: user.fullName || patientData.fullName,
            });
          }
        }

        if (isMounted && auditRes.status === 'fulfilled' && auditRes.value?.success && Array.isArray(auditRes.value.data)) {
          setLiveAuditTrail(auditRes.value.data);
        }
      } catch (e) {
        // Continue with cached context data smoothly
      }
    };

    fetchLatest();
    return () => {
      isMounted = false;
    };
  }, []);

  const medicalProfile = patientData.medicalProfile || {};
  const auditTrail = liveAuditTrail.length > 0 ? liveAuditTrail : (patientData.auditTrail || []);

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-20 px-2 sm:px-0">
      {/* 1. Patient Profile Header */}
      <Card className="p-4 sm:p-5 border border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-lifelink-600 text-white flex items-center justify-center shadow-md shadow-lifelink-600/20 shrink-0">
              <User className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  {patientData.fullName
                    ? `Welcome, ${patientData.fullName.split(' ')[0]}`
                    : 'Welcome to LifeLink'}
                </h1>
                <Badge
                  variant={patientData.identityVerificationStatus === 'demo_verified' ? 'green' : 'amber'}
                  size="sm"
                  icon={ShieldCheck}
                >
                  {patientData.identityVerificationStatus === 'demo_verified'
                    ? 'Demo Verified (Prototype)'
                    : 'Demo: Not Verified'}
                </Badge>
              </div>
              <p className="text-xs font-semibold text-slate-500 font-mono mt-0.5">
                LifeLink ID:{' '}
                <span className="text-lifelink-700 font-bold">
                  {patientData.lifeLinkId || 'Pending Registration'}
                </span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {patientData.age || patientData.gender ? (
                  <>
                    {patientData.age ? `Age: ${patientData.age}` : ''}
                    {patientData.age && patientData.gender ? ' • ' : ''}
                    {patientData.gender || ''}
                  </>
                ) : (
                  <span className="text-slate-400">Complete your profile to get started</span>
                )}
                <span className="text-slate-400 ml-1.5">• Demo verification only (Not verified by UIDAI)</span>
              </p>
            </div>
          </div>

          <Link
            to="/medical-info"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors"
            title="Edit Medical Profile"
          >
            <Edit3 className="w-4 h-4" />
          </Link>
        </div>
      </Card>

      {/* 2. Emergency Health QR Card matching Screenshot 1 */}
      <Card className="p-5 border-2 border-lifelink-200 bg-gradient-to-br from-lifelink-50/60 via-white to-sky-50/40">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="blue" size="sm" icon={QrCode}>
              Emergency Ready
            </Badge>
            <h2 className="text-base font-bold text-slate-900">
              Your LifeLink Health QR
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed max-w-xs">
              Contains limited critical info for first responders. Safe to share on phone lock-screen.
            </p>
          </div>

          <div
            onClick={() => navigate('/qr-code')}
            className="w-16 h-16 bg-white p-2 rounded-2xl border border-lifelink-200 shadow-sm flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shrink-0"
          >
            <QrCode className="w-10 h-10 text-lifelink-700" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 mt-4 pt-3 border-t border-lifelink-100">
          <Button
            variant="primary"
            size="sm"
            icon={QrCode}
            onClick={() => navigate('/qr-code')}
          >
            View Emergency QR
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={ShieldCheck}
            onClick={() => navigate('/qr-code')}
          >
            Manage / Rotate QR
          </Button>
        </div>
      </Card>

      {/* 3. Medical Information Section matching Screenshot 3 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Medical Information
          </h3>
          <Link
            to="/medical-info"
            className="text-xs font-bold text-lifelink-600 hover:text-lifelink-700 flex items-center gap-1"
          >
            Edit Records <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <Card className="divide-y divide-slate-100 border border-slate-200">
          {/* Blood Group */}
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Droplet className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">Blood Group</p>
                <p className="text-sm font-extrabold text-slate-900">
                  {medicalProfile.bloodGroup || 'Not specified'}
                </p>
              </div>
            </div>
            {medicalProfile.bloodGroup ? (
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-extrabold text-xs border border-rose-100">
                {medicalProfile.bloodGroupShort || medicalProfile.bloodGroup}
              </span>
            ) : (
              <Link
                to="/medical-info"
                className="text-xs text-lifelink-600 font-bold hover:underline"
              >
                + Add
              </Link>
            )}
          </div>

          {/* Allergies */}
          <div className="p-3.5 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-slate-700">Allergies</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {(medicalProfile.allergies || []).length === 0 ? (
                  <span className="text-xs text-slate-400 italic">No allergies recorded</span>
                ) : (
                  (medicalProfile.allergies || []).map((allergy, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-xs font-semibold border border-amber-200"
                    >
                      {allergy}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Medical History */}
          <div className="p-3.5 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0 mt-0.5">
              <Heart className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">Medical History</p>
              <p className="text-xs font-semibold text-slate-900 mt-0.5">
                {(medicalProfile.medicalHistory || []).length > 0
                  ? medicalProfile.medicalHistory.join(', ')
                  : 'No chronic conditions recorded'}
              </p>
            </div>
          </div>

          {/* Current Medications */}
          <div className="p-3.5 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
              <Pill className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">Current Medications</p>
              <ul className="text-xs font-semibold text-slate-900 list-disc list-inside mt-0.5 space-y-0.5">
                {(medicalProfile.currentMedications || []).length > 0 ? (
                  medicalProfile.currentMedications.map((med, idx) => (
                    <li key={idx}>{med}</li>
                  ))
                ) : (
                  <li className="list-none text-slate-400 italic">No current medications listed</li>
                )}
              </ul>
            </div>
          </div>

          {/* Surgical History */}
          <div className="p-3.5 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">Surgical History</p>
              <p className="text-xs font-semibold text-slate-900 mt-0.5">
                {(medicalProfile.surgicalHistory || []).length > 0
                  ? medicalProfile.surgicalHistory.join(', ')
                  : 'None recorded'}
              </p>
            </div>
          </div>

          {/* Lab Reports */}
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">Lab Diagnostic Reports</p>
                <p className="text-xs font-medium text-slate-500">
                  {(medicalProfile.labReports || []).length} report record(s) attached
                </p>
              </div>
            </div>
            <Link
              to="/medical-info"
              className="text-xs font-bold text-lifelink-600 hover:underline"
            >
              View / Manage
            </Link>
          </div>
        </Card>
      </div>

      {/* 4. Emergency Contact Section */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 px-1">
          Emergency Contact
        </h3>
        {medicalProfile.emergencyContact?.name ? (
          <Card className="p-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold">
                    {medicalProfile.emergencyContact.relationship || 'Emergency Contact'}
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {medicalProfile.emergencyContact.name}
                  </p>
                  <p className="text-xs font-semibold text-slate-700 font-mono">
                    {medicalProfile.emergencyContact.phone}
                  </p>
                </div>
              </div>

              {medicalProfile.emergencyContact.phone && (
                <a
                  href={`tel:${medicalProfile.emergencyContact.phone}`}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm hover:bg-emerald-700 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call
                </a>
              )}
            </div>
          </Card>
        ) : (
          <Card className="p-4 border border-dashed border-slate-300 text-center space-y-2 bg-slate-50/50">
            <Phone className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">No emergency contact added yet.</p>
            <Link
              to="/medical-info"
              className="inline-flex items-center gap-1 text-xs font-bold text-lifelink-600 hover:text-lifelink-700"
            >
              + Add Emergency Contact
            </Link>
          </Card>
        )}
      </div>

      {/* 5. Funding / Insurance Contact Section */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 px-1">
          Funding &amp; Insurance Contact
        </h3>
        {medicalProfile.fundingContact?.provider ? (
          <Card className="p-4 border border-slate-200 bg-slate-50/50">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-lifelink-50 text-lifelink-600 flex items-center justify-center shrink-0 mt-0.5">
                <CreditCard className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">
                    {medicalProfile.fundingContact.provider}
                  </p>
                  <Badge variant="green" size="sm">
                    Active Cover
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  Policy: {medicalProfile.fundingContact.policyNumber || 'N/A'}
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="p-4 border border-dashed border-slate-300 text-center space-y-2 bg-slate-50/50">
            <CreditCard className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">No health insurance or funding contact added.</p>
            <Link
              to="/medical-info"
              className="inline-flex items-center gap-1 text-xs font-bold text-lifelink-600 hover:text-lifelink-700"
            >
              + Add Insurance Details
            </Link>
          </Card>
        )}
      </div>

      {/* 6. Audit Trail Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <History className="w-4 h-4 text-lifelink-600" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Audit Trail (Access Log)
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            {auditTrail.length} events logged
          </span>
        </div>

        <Card className="p-4 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-lifelink-800 bg-lifelink-50 p-2.5 rounded-xl border border-lifelink-100">
            <ShieldCheck className="w-4 h-4 text-lifelink-600 shrink-0" />
            <span>Track who accessed your medical information in real time.</span>
          </div>

          <div className="divide-y divide-slate-100">
            {auditTrail.map((log) => (
              <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900">{log.accessorName}</p>
                  <p className="text-[11px] text-slate-500">
                    {log.accessorRole} • {log.location}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    {log.timestamp}
                  </p>
                </div>
                <Badge
                  variant={log.accessType === 'ACCESS GRANTED' ? 'green' : 'amber'}
                  size="sm"
                >
                  {log.accessType}
                </Badge>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>This audit trail is visible to patient and doctors. It cannot be altered or deleted.</span>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default PatientDashboard;
