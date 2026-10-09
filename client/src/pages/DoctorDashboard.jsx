import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Stethoscope,
  ShieldCheck,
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
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

export const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { doctorData, patientData } = useAuth();
  const checklist = doctorData.verificationChecklist;

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-20 px-2 sm:px-0">
      {/* 1. Doctor Profile Header */}
      <Card className="p-4 sm:p-5 border border-slate-200">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
            <Stethoscope className="w-8 h-8" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                {doctorData.fullName}
              </h1>
              <Badge variant="green" size="sm" icon={ShieldCheck}>
                Verified MD
              </Badge>
            </div>
            <p className="text-xs font-semibold text-slate-600 font-mono mt-0.5">
              Reg. No: <span className="text-emerald-700 font-bold">{doctorData.medicalRegistrationNumber}</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span>{doctorData.specialization} • {doctorData.hospitalName}</span>
            </p>
          </div>
        </div>
      </Card>

      {/* 2. QR Scan Quick Trigger Action matching Screenshot 2 */}
      <Card className="p-5 border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/50 via-white to-sky-50/30">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="green" size="sm" icon={ScanLine}>
              Emergency Ready
            </Badge>
            <h2 className="text-base font-bold text-slate-900">
              Scan Patient Emergency QR
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Retrieve full verified medical records and log secure audit trail entry.
            </p>
          </div>

          <div
            onClick={() => navigate('/scan')}
            className="w-16 h-16 bg-white p-2 rounded-2xl border border-emerald-200 shadow-md flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shrink-0"
          >
            <ScanLine className="w-9 h-9 text-emerald-600" />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-emerald-100">
          <Button
            variant="primary"
            size="md"
            fullWidth
            icon={ScanLine}
            onClick={() => navigate('/scan')}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            Launch Emergency QR Scanner
          </Button>
        </div>
      </Card>

      {/* 3. Doctor Verification Checklist matching Screenshot 2 Panel 2 */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Doctor Verification Status
          </h3>
          <Badge variant="green" size="sm" icon={CheckCircle2}>
            All Verified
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
                  {checklist.medicalRegistration.label}
                </p>
                <p className="text-[11px] text-slate-500">
                  MCV / State Medical Council Verification
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
            </span>
          </div>

          {/* Item 2 */}
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {checklist.governmentIdProof.label}
                </p>
                <p className="text-[11px] text-slate-500">
                  Government Identity Certificate
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
            </span>
          </div>

          {/* Item 3 */}
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {checklist.professionalEmail.label}
                </p>
                <p className="text-[11px] text-slate-500">
                  {doctorData.email}
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
            </span>
          </div>

          {/* Item 4 */}
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {checklist.workplaceVerification.label}
                </p>
                <p className="text-[11px] text-slate-500">
                  {doctorData.hospitalName}
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
            </span>
          </div>
        </Card>

        {/* Verification banner matching Screenshot 2 */}
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Verification Successful! Your doctor credentials grant full medical access in emergencies.</span>
        </div>
      </div>

      {/* 4. Recent Emergency Patient Access Log */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 px-1">
          Recent Patient Emergency Scans
        </h3>

        <Card className="p-4 border border-slate-200">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            onClick={() => navigate('/access-result?role=doctor')}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-lifelink-600 text-white flex items-center justify-center font-bold text-sm">
                VK
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{patientData.fullName}</p>
                <p className="text-[11px] text-slate-500 font-mono">
                  ID: {patientData.lifeLinkId} • Blood: {patientData.medicalProfile.bloodGroupShort}
                </p>
                <p className="text-[10px] text-slate-400">Accessed: 10 Aug 2025, 09:47 AM</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="green" size="sm">Full Access</Badge>
              <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

const ChevronRightIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
  </svg>
);

export default DoctorDashboard;
