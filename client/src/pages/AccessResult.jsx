import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  Droplet,
  AlertTriangle,
  Heart,
  Pill,
  ClipboardList,
  FileText,
  Phone,
  Lock,
  ArrowLeft,
  Info,
  CheckCircle2,
  Stethoscope,
  Ambulance,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import { useAuth } from '../context/AuthContext';

export const AccessResult = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { patientData, currentRole } = useAuth();
  const { medicalProfile } = patientData;

  // View mode: 'paramedic' (limited) or 'doctor' (full)
  const [viewMode, setViewMode] = useState(() => {
    const roleParam = searchParams.get('role');
    return roleParam === 'doctor' || currentRole === 'doctor' ? 'doctor' : 'paramedic';
  });

  const isDoctorView = viewMode === 'doctor';

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-2 sm:px-0">
      <PageHeader
        title={isDoctorView ? 'Patient Medical Information' : 'Limited Emergency Information'}
        subtitle={isDoctorView ? 'Full Authorized Physician Access' : 'First Responder Triage Summary'}
        backTo={isDoctorView ? '/doctor-dashboard' : '/paramedic-scan'}
      />

      {/* Role Toggle Switch for demonstration inspection */}
      <div className="p-1 bg-slate-200/80 rounded-2xl grid grid-cols-2 gap-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setViewMode('paramedic')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${
            !isDoctorView
              ? 'bg-white text-amber-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Ambulance className="w-3.5 h-3.5 text-amber-600" />
          Paramedic Access (Limited)
        </button>
        <button
          type="button"
          onClick={() => setViewMode('doctor')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${
            isDoctorView
              ? 'bg-white text-emerald-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
          Doctor Access (Complete)
        </button>
      </div>

      {/* Patient Profile Card matching Screenshot 3 */}
      <Card className="p-4 sm:p-5 border border-slate-200">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-lifelink-600 text-white flex items-center justify-center shadow-md shadow-lifelink-600/20 shrink-0">
            <User className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                {patientData.fullName}
              </h2>
              <Badge variant="green" size="sm" icon={ShieldCheck}>
                Verified
              </Badge>
            </div>
            <p className="text-xs font-semibold text-slate-500 font-mono mt-0.5">
              LifeLink ID: <span className="text-lifelink-700 font-bold">{patientData.lifeLinkId}</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Age: {patientData.age} • {patientData.gender}
            </p>
          </div>
        </div>
      </Card>

      {/* PARAMEDIC LIMITED EMERGENCY VIEW matching Screenshot 3 Panel 3 */}
      {!isDoctorView ? (
        <div className="space-y-3.5">
          {/* Emergency Alert Banner */}
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-center">
            <p className="text-xs font-extrabold tracking-wider text-rose-700 uppercase">
              🚨 Emergency Information Only
            </p>
          </div>

          <Card className="divide-y divide-slate-100 border border-slate-200">
            {/* Blood Group with large badge B+ */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Droplet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-600">Blood Group</p>
                  <p className="text-sm font-bold text-slate-900">{medicalProfile.bloodGroup}</p>
                </div>
              </div>
              <span className="w-10 h-10 rounded-xl bg-rose-600 text-white font-extrabold text-base flex items-center justify-center shadow-sm">
                {medicalProfile.bloodGroupShort}
              </span>
            </div>

            {/* Critical Allergies */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-slate-600">Critical Allergies</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {medicalProfile.allergies.map((allergy, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 text-xs font-bold border border-amber-200"
                    >
                      {allergy}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Major Conditions */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0 mt-0.5">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Major Conditions</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {medicalProfile.medicalHistory.join(', ')}
                </p>
              </div>
            </div>

            {/* Current Medications (Critical) */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                <Pill className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Current Medications (Critical)</p>
                <ul className="text-xs font-semibold text-slate-900 list-disc list-inside mt-1 space-y-0.5">
                  {medicalProfile.currentMedications.map((med, idx) => (
                    <li key={idx}>{med}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-600">Emergency Contact</p>
                  <p className="text-xs font-bold text-slate-900">
                    {medicalProfile.emergencyContact.name} ({medicalProfile.emergencyContact.relationship})
                  </p>
                  <p className="text-xs font-mono font-bold text-slate-700">
                    {medicalProfile.emergencyContact.phone}
                  </p>
                </div>
              </div>
              <a
                href={`tel:${medicalProfile.emergencyContact.phone}`}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm hover:bg-emerald-700"
              >
                <Phone className="w-3.5 h-3.5" />
                Call Now
              </a>
            </div>
          </Card>

          {/* Paramedic limitation banner matching Screenshot 3 Panel 3 */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 flex items-start gap-3 text-blue-950">
            <Info className="w-5 h-5 text-lifelink-600 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              This is limited emergency information. Full medical history, surgical history, and lab reports are restricted to verified doctors only.
            </p>
          </div>
        </div>
      ) : (
        /* DOCTOR FULL MEDICAL ACCESS matching Screenshot 3 Panel 1 */
        <div className="space-y-3.5">
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <p className="text-xs font-extrabold tracking-wider text-emerald-800 uppercase flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Verified Physician Full Medical Access
            </p>
          </div>

          <Card className="divide-y divide-slate-100 border border-slate-200">
            {/* Medical History */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0 mt-0.5">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Medical History</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {medicalProfile.medicalHistory.join(', ')}
                </p>
              </div>
            </div>

            {/* Blood Group */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Droplet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-600">Blood Group</p>
                  <p className="text-sm font-bold text-slate-900">{medicalProfile.bloodGroup}</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-extrabold text-xs border border-rose-100">
                {medicalProfile.bloodGroupShort}
              </span>
            </div>

            {/* Allergies */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Allergies</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {medicalProfile.allergies.join(', ')}
                </p>
              </div>
            </div>

            {/* Current Medications */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                <Pill className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Current Medications</p>
                <ul className="text-xs font-semibold text-slate-900 list-disc list-inside mt-0.5">
                  {medicalProfile.currentMedications.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Surgical History */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600">Surgical History</p>
                <p className="text-xs font-bold text-slate-900 mt-0.5">
                  {medicalProfile.surgicalHistory.join(', ')}
                </p>
              </div>
            </div>

            {/* Lab Reports */}
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <FileText className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-slate-600">Lab Diagnostic Reports</p>
                <div className="space-y-1.5 mt-1.5">
                  {medicalProfile.labReports.map((report) => (
                    <div
                      key={report.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{report.name}</p>
                        <p className="text-[10px] text-slate-500">{report.hospital} • {report.date}</p>
                      </div>
                      <Badge variant="green" size="sm">{report.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Doctor bottom notice matching Screenshot 3 Panel 1 */}
          <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-600">
            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
            <span>This is complete medical information. Accessed by verified doctors only. Access has been recorded on the immutable audit trail.</span>
          </div>
        </div>
      )}

      {/* Return to Scan Button */}
      <div className="pt-2">
        <Button
          variant="outline"
          size="md"
          fullWidth
          icon={ArrowLeft}
          onClick={() => navigate('/scan')}
        >
          Scan Another Patient QR
        </Button>
      </div>
    </div>
  );
};

export default AccessResult;
