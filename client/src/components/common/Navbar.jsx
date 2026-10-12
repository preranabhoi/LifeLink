import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HeartPulse,
  User,
  Stethoscope,
  Ambulance,
  Database,
  RefreshCw,
  Download,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar = ({
  serverStatus,
  onRefreshHealth,
  isCheckingHealth,
  isInstallable = false,
  onInstallApp,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentRole, switchRole } = useAuth();

  const isLockScreen = location.search.includes('lockscreen=true');
  if (isLockScreen) return null;

  const isDbConnected = serverStatus?.db?.isConnected;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Team Name */}
        <Link to="/welcome" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 flex items-center justify-center text-white shadow-md shadow-lifelink-500/20 group-hover:scale-105 transition-transform">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Life<span className="text-lifelink-600">Link</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-lifelink-50 text-lifelink-700 border border-lifelink-100">
                LifeSync
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
              Emergency Health Access
            </p>
          </div>
        </Link>

        {/* Center / Right controls: Active Persona + Status */}
        <div className="flex items-center gap-2">
          {/* Active Persona Pill */}
          <div className="hidden sm:flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => {
                switchRole('patient');
                navigate('/patient-dashboard');
              }}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                currentRole === 'patient'
                  ? 'bg-white text-lifelink-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Patient
            </button>
            <button
              onClick={() => {
                switchRole('doctor');
                navigate('/doctor-dashboard');
              }}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                currentRole === 'doctor'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Doctor
            </button>
            <button
              onClick={() => {
                switchRole('paramedic');
                navigate('/paramedic-scan');
              }}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                currentRole === 'paramedic'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Paramedic
            </button>
            <button
              onClick={() => {
                switchRole('admin');
                navigate('/admin/doctor-review');
              }}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                currentRole === 'admin'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Admin
            </button>
          </div>

            {/* Install PWA Button */}
            {isInstallable && (
              <button
                onClick={onInstallApp}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-lifelink-600 hover:bg-lifelink-700 text-white shadow-xs transition-colors"
                title="Install LifeLink PWA"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install</span>
              </button>
            )}

            {/* Database & Backend Status indicator */}
            <button
              onClick={onRefreshHealth}
              disabled={isCheckingHealth}
              title="Click to re-probe backend API & MongoDB status"
              className="flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
            {/* API dot */}
            <span
              className={`w-2 h-2 rounded-full ${
                serverStatus?.status === 'online'
                  ? 'bg-emerald-500 animate-pulse'
                  : serverStatus?.status === 'checking'
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
              }`}
            />
            <span className="text-[11px] text-slate-700">
              {serverStatus?.status === 'online' ? 'API: Live' : 'API: Offline'}
            </span>

            {/* DB indicator */}
            <span className="text-slate-300">|</span>
            <span
              className={`w-2 h-2 rounded-full ${
                isDbConnected
                  ? 'bg-emerald-500'
                  : 'bg-amber-400'
              }`}
            />
            <span className="text-[11px] text-slate-700 hidden sm:inline">
              {isDbConnected ? 'DB: Connected' : 'DB: Decoupled'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
