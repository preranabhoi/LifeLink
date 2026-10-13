import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  User,
  Stethoscope,
  Ambulance,
  ShieldCheck,
  QrCode,
  LogIn,
  UserPlus,
  Clock,
  Lock,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';

export const Welcome = () => {
  const navigate = useNavigate();

  const handleRoleAction = (role, mode) => {
    navigate(`/login?role=${role}&mode=${mode}`);
  };

  return (
    <div className="max-w-xl mx-auto py-3 px-3 sm:px-0 space-y-5">
      {/* Brand Header */}
      <div className="text-center space-y-2 pt-1">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-lifelink-600 text-white flex items-center justify-center shadow-lg shadow-lifelink-600/20">
          <HeartPulse className="w-9 h-9" />
        </div>
        <div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Life<span className="text-lifelink-600">Link</span>
            </h1>
            <Badge variant="blue" size="sm">
              Team LifeSync
            </Badge>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-slate-700 mt-1">
            Emergency Medical Access
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-md mx-auto mt-1 leading-relaxed">
            “Your critical health information, available when every second matters.”
          </p>
        </div>
      </div>

      {/* Role Selection Directive */}
      <div className="text-center pt-1">
        <span className="text-xs font-bold uppercase tracking-wider text-lifelink-700 bg-sky-50 px-3 py-1 rounded-full border border-sky-100">
          Select Your Healthcare Role
        </span>
      </div>

      {/* 3 Prominent Role Cards */}
      <div className="space-y-4">
        {/* Role 1: Patient */}
        <Card className="p-4 sm:p-5 border-2 border-slate-200/90 hover:border-lifelink-500 transition-all shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-lifelink-600 flex items-center justify-center shrink-0 border border-sky-100">
              <User className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Patient
                </h3>
                <Badge variant="blue" size="sm" icon={QrCode}>
                  Emergency QR
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Maintain your critical medical profile, blood group, allergies, medications, and generate a secure emergency QR code.
              </p>

              {/* Distinct Actions: Login & Register */}
              <div className="grid grid-cols-2 gap-2 mt-3.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  id="btn-patient-login"
                  onClick={() => handleRoleAction('patient', 'login')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-lifelink-700 bg-sky-50 hover:bg-sky-100 transition-colors border border-sky-200"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login
                </button>
                <button
                  type="button"
                  id="btn-patient-register"
                  onClick={() => handleRoleAction('patient', 'register')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-white bg-lifelink-600 hover:bg-lifelink-700 transition-colors shadow-sm shadow-lifelink-600/30"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Create Account
                </button>
              </div>
            </div>
          </div>
        </Card>

        {/* Role 2: Doctor */}
        <Card className="p-4 sm:p-5 border-2 border-slate-200/90 hover:border-lifelink-500 transition-all shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-lifelink-600 flex items-center justify-center shrink-0 border border-sky-100">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Doctor
                </h3>
                <Badge variant="blue" size="sm" icon={ShieldCheck}>
                  Verified License
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Physician portal for registered doctors. Scan patient QRs to retrieve authorized medical histories, surgical records, and clinical lab details.
              </p>

              {/* Distinct Actions: Login & Register */}
              <div className="grid grid-cols-2 gap-2 mt-3.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  id="btn-doctor-login"
                  onClick={() => handleRoleAction('doctor', 'login')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-lifelink-700 bg-sky-50 hover:bg-sky-100 transition-colors border border-sky-200"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login
                </button>
                <button
                  type="button"
                  id="btn-doctor-register"
                  onClick={() => handleRoleAction('doctor', 'register')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-white bg-lifelink-600 hover:bg-lifelink-700 transition-colors shadow-sm shadow-lifelink-600/30"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Register Doctor
                </button>
              </div>
            </div>
          </div>
        </Card>

        {/* Role 3: Paramedic */}
        <Card className="p-4 sm:p-5 border-2 border-slate-200/90 hover:border-amber-500 transition-all shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
              <Ambulance className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Paramedic
                </h3>
                <Badge variant="amber" size="sm" icon={Clock}>
                  Rapid Triage
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Emergency ambulance & first-responder interface. Scan QRs for immediate triage information: blood group, critical allergies, and emergency contacts.
              </p>

              {/* Distinct Actions: Login & Register */}
              <div className="grid grid-cols-2 gap-2 mt-3.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  id="btn-paramedic-login"
                  onClick={() => handleRoleAction('paramedic', 'login')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors border border-amber-200"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login
                </button>
                <button
                  type="button"
                  id="btn-paramedic-register"
                  onClick={() => handleRoleAction('paramedic', 'register')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 transition-colors shadow-sm shadow-amber-600/30"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Register Paramedic
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Security & Access Guarantee Banner */}
      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 text-center space-y-1">
        <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-700">
          <Lock className="w-3.5 h-3.5 text-lifelink-600" />
          Server-Side Role Authorization & Full Audit Logging
        </div>
        <p className="text-[11px] text-slate-500">
          All emergency scans and medical record requests are cryptographically verified and recorded in the audit trail.
        </p>
      </div>
    </div>
  );
};

export default Welcome;
