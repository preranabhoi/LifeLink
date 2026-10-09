import React from 'react';
import {
  HeartPulse,
  ShieldCheck,
  Activity,
  QrCode,
  Smartphone,
  UserCheck,
  FileText,
  Server,
  Database,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import MobileFrame from '../components/layout/MobileFrame';

export const Home = ({ serverStatus, onRefreshHealth, isCheckingHealth }) => {
  const isOnline = serverStatus?.status === 'online';

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="text-center max-w-3xl mx-auto pt-4 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-lifelink-50 border border-lifelink-200 text-lifelink-700 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-lifelink-600" />
          <span>Stage 1 Foundation • LifeSync Team</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Emergency Health Access <br />
          <span className="bg-gradient-to-r from-lifelink-700 via-lifelink-600 to-sky-500 bg-clip-text text-transparent">
            Powered by LifeLink QR
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          A secure, rapid-response medical profile system designed for instant access during emergencies. Built with MERN stack for high-performance Android mobile delivery.
        </p>

        {/* Action / Health Check Quick Trigger */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            variant="primary"
            size="md"
            icon={RefreshCw}
            disabled={isCheckingHealth}
            onClick={onRefreshHealth}
            className={isCheckingHealth ? 'opacity-75' : ''}
          >
            {isCheckingHealth ? 'Testing Connection...' : 'Test Backend Connection'}
          </Button>
          <a
            href="#mobile-preview"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            <Smartphone className="w-4 h-4 text-slate-600" />
            Explore Mobile Demo
          </a>
        </div>
      </section>

      {/* Backend Health Check Live Card */}
      <section className="max-w-4xl mx-auto">
        <Card className="p-6 border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isOnline
                    ? 'bg-emerald-100 text-emerald-700'
                    : serverStatus?.status === 'checking'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  Backend API Health Monitor
                  <span className="text-xs font-normal text-slate-500 font-mono">
                    /api/health
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time status check between React/Vite frontend and Express backend
                </p>
              </div>
            </div>

            <Badge
              variant={isOnline ? 'green' : serverStatus?.status === 'checking' ? 'amber' : 'red'}
              size="md"
              icon={isOnline ? CheckCircle2 : AlertCircle}
            >
              {isOnline
                ? 'Backend Operational'
                : serverStatus?.status === 'checking'
                ? 'Connecting to API...'
                : 'Backend Unreachable'}
            </Badge>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                <Server className="w-3.5 h-3.5 text-lifelink-600" />
                <span>API Service</span>
              </div>
              <p className="text-sm font-bold text-slate-900">
                {serverStatus?.data?.service || 'LifeLink API'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Node.js & Express (Port: 5000)
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                <Database className="w-3.5 h-3.5 text-lifelink-600" />
                <span>Database Engine</span>
              </div>
              <p className="text-sm font-bold text-slate-900 capitalize">
                {serverStatus?.data?.database?.status || 'Ready for Atlas Connection'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                MongoDB Atlas & Mongoose
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                <Clock className="w-3.5 h-3.5 text-lifelink-600" />
                <span>Server Uptime</span>
              </div>
              <p className="text-sm font-bold text-slate-900">
                {serverStatus?.data?.uptime || 'Active'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Environment: {serverStatus?.data?.environment || 'development'}
              </p>
            </div>
          </div>

          {/* Raw JSON Payload Accordion */}
          {serverStatus?.data && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <details className="text-xs text-slate-600 cursor-pointer">
                <summary className="font-semibold text-lifelink-600 hover:text-lifelink-700 select-none">
                  View raw health check response payload
                </summary>
                <pre className="mt-2 p-3 bg-slate-900 text-slate-100 rounded-xl overflow-x-auto text-[11px] font-mono">
                  {JSON.stringify(serverStatus.data, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </Card>
      </section>

      {/* Mobile Demo Preview Section */}
      <section id="mobile-preview" className="max-w-5xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">
            LifeLink Mobile Interface Architecture
          </h2>
          <p className="text-sm text-slate-600">
            Source-of-truth visual layout modeled after the patient & doctor emergency journey designs.
          </p>
        </div>

        <MobileFrame>
          {/* Inside Mobile Frame content */}
          <div className="p-4 space-y-4">
            {/* App Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-lifelink-600 flex items-center justify-center text-white">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-base tracking-tight text-slate-900">
                  Life<span className="text-lifelink-600">Link</span>
                </span>
              </div>
              <span className="text-[10px] bg-lifelink-50 text-lifelink-700 font-bold px-2 py-0.5 rounded-full border border-lifelink-200">
                LifeSync Demo
              </span>
            </div>

            {/* Mobile Hero Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-lifelink-700 to-lifelink-500 text-white shadow-md">
              <div className="flex items-center gap-2 text-xs font-semibold text-lifelink-100 mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>Instant Access in Emergencies</span>
              </div>
              <h3 className="text-base font-bold leading-tight">
                Your Health. Your Control.
              </h3>
              <p className="text-xs text-lifelink-100 mt-1 leading-relaxed">
                Critical health details accessible via QR scan for verified first responders.
              </p>
            </div>

            {/* Journey Pillars matching Screenshots */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                Platform Journeys (Roadmap)
              </p>

              {/* 1. Patient Journey */}
              <div className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-sm flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-lifelink-600 flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900">1. Patient Registration & QR</h4>
                  <p className="text-[11px] text-slate-500 truncate">Account creation, profile & lock-screen QR</p>
                </div>
                <span className="text-[10px] font-semibold text-lifelink-600 bg-lifelink-50 px-2 py-0.5 rounded">
                  Stage 2
                </span>
              </div>

              {/* 2. Doctor Journey */}
              <div className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-sm flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900">2. Doctor Verification & Scan</h4>
                  <p className="text-[11px] text-slate-500 truncate">Credential review & instant emergency QR scanner</p>
                </div>
                <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                  Stage 3
                </span>
              </div>

              {/* 3. Paramedic Access & Audit */}
              <div className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-sm flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900">3. Emergency Info & Audit Trail</h4>
                  <p className="text-[11px] text-slate-500 truncate">Critical allergies, blood group & access audit log</p>
                </div>
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                  Stage 4
                </span>
              </div>
            </div>

            {/* Simulated QR Mockup Card */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                <QrCode className="w-7 h-7 text-lifelink-600" />
              </div>
              <h4 className="text-xs font-bold text-slate-900">LifeLink Health QR System</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Emergency QR will generate securely once patient profile and emergency contacts are saved.
              </p>
            </div>
          </div>
        </MobileFrame>
      </section>

      {/* Foundation Architecture Details */}
      <section className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-5 h-5 text-lifelink-600" />
            <h3 className="text-base font-bold text-slate-900">
              Clean Monorepo Architecture
            </h3>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>client/</strong>: React 18, Vite 6, Tailwind CSS, React Router DOM, Lucide React.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>server/</strong>: Node.js, Express, Mongoose, JWT, bcryptjs, Morgan logger.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Modular Layout</strong>: controllers, middleware, models, routes, config, and utils.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Security</strong>: Environment secrets separated via <code>.env</code> with zero hardcoded credentials.</span>
            </li>
          </ul>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-5 h-5 text-lifelink-600" />
            <h3 className="text-base font-bold text-slate-900">
              Identity Verification Compliance
            </h3>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1.5">
            <p className="font-semibold">⚠️ Verification Note (Rule 10 Compliance)</p>
            <p>
              In accordance with project safety guidelines, this prototype uses simulated/mock verification flows. Real UIDAI/Aadhaar OTP production verification is neither implemented nor claimed as verified.
            </p>
          </div>
          <p className="text-xs text-slate-500 mt-3">
            Subsequent stages will provide clear demonstration mechanisms for demo verification without security risks.
          </p>
        </Card>
      </section>
    </div>
  );
};

export default Home;
