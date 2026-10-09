import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  User,
  Stethoscope,
  Ambulance,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  QrCode,
  Lock,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

export const Welcome = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSelectRole = (role, redirectPath) => {
    login(role);
    navigate(redirectPath);
  };

  return (
    <div className="max-w-xl mx-auto py-4 px-2 sm:px-0 space-y-6">
      {/* Brand Header */}
      <div className="text-center space-y-3">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-lifelink-700 via-lifelink-600 to-sky-500 text-white flex items-center justify-center shadow-xl shadow-lifelink-600/20 animate-pulse-subtle">
          <HeartPulse className="w-9 h-9" />
        </div>
        <div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Life<span className="text-lifelink-600">Link</span>
            </h1>
            <Badge variant="blue" size="sm">
              by LifeSync
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Instant Health Information Access in Medical Emergencies
          </p>
        </div>
      </div>

      {/* Role Selection Heading */}
      <div className="text-center">
        <h2 className="text-base sm:text-lg font-bold text-slate-800">
          Choose Your Portal
        </h2>
        <p className="text-xs text-slate-500">
          Select a persona to explore the LifeLink emergency ecosystem
        </p>
      </div>

      {/* 3 Role Selection Cards */}
      <div className="space-y-3.5">
        {/* Card 1: Patient */}
        <Card
          hoverEffect
          onClick={() => handleSelectRole('patient', '/patient-dashboard')}
          className="p-4 border-2 border-slate-200/80 hover:border-lifelink-500 transition-all cursor-pointer group"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-lifelink-50 text-lifelink-600 flex items-center justify-center group-hover:bg-lifelink-600 group-hover:text-white transition-colors shrink-0">
              <User className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-lifelink-700 transition-colors">
                  Patient Portal
                </h3>
                <span className="text-[11px] font-bold text-lifelink-600 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Enter <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Create emergency profile, configure blood group & allergies, and generate lock-screen health QR.
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <Badge variant="blue" size="sm" icon={QrCode}>
                  Health QR
                </Badge>
                <Badge variant="green" size="sm" icon={ShieldCheck}>
                  Verified Profile
                </Badge>
              </div>
            </div>
          </div>
        </Card>

        {/* Card 2: Doctor */}
        <Card
          hoverEffect
          onClick={() => handleSelectRole('doctor', '/doctor-dashboard')}
          className="p-4 border-2 border-slate-200/80 hover:border-emerald-500 transition-all cursor-pointer group"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Doctor / Medical Officer
                </h3>
                <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Enter <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Verified physician portal with credential checks, instant QR scanner, and complete medical diagnostics.
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <Badge variant="green" size="sm" icon={ShieldCheck}>
                  Full Medical Access
                </Badge>
                <Badge variant="slate" size="sm" icon={Lock}>
                  Audit Trail
                </Badge>
              </div>
            </div>
          </div>
        </Card>

        {/* Card 3: Paramedic */}
        <Card
          hoverEffect
          onClick={() => handleSelectRole('paramedic', '/paramedic-scan')}
          className="p-4 border-2 border-slate-200/80 hover:border-amber-500 transition-all cursor-pointer group"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors shrink-0">
              <Ambulance className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                  Paramedic / First Responder
                </h3>
                <span className="text-[11px] font-bold text-amber-600 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Enter <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Rapid roadside QR scanner with instant access to critical allergies, blood group, and emergency contacts.
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <Badge variant="amber" size="sm" icon={Sparkles}>
                  Emergency Summary
                </Badge>
                <Badge variant="red" size="sm">
                  Fast Triage
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Alternative Direct Login Action */}
      <div className="pt-2 text-center">
        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={() => navigate('/login')}
        >
          Sign In with Existing Account
        </Button>
      </div>

      {/* Tagline Footer */}
      <div className="p-3 bg-lifelink-50/60 rounded-2xl border border-lifelink-100/80 text-center">
        <p className="text-xs font-semibold text-lifelink-800">
          Your Health. Your Control. Instant Access in Emergencies.
        </p>
      </div>
    </div>
  );
};

export default Welcome;
