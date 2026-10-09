import React from 'react';
import { HeartPulse, Shield, Activity, Radio } from 'lucide-react';
import Badge from './Badge';

export const Navbar = ({ serverStatus, onRefreshHealth, isCheckingHealth }) => {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Team Name */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 flex items-center justify-center text-white shadow-md shadow-lifelink-500/20">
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
              QR-Based Emergency Health Access
            </p>
          </div>
        </div>

        {/* Status Indicator & Health Refresh */}
        <div className="flex items-center gap-3">
          <button
            onClick={onRefreshHealth}
            disabled={isCheckingHealth}
            title="Click to probe backend API status"
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                serverStatus?.status === 'online'
                  ? 'bg-emerald-500 animate-pulse'
                  : serverStatus?.status === 'checking'
                  ? 'bg-amber-400 animate-spin'
                  : 'bg-rose-500'
              }`}
            />
            <span className="text-slate-700">
              {serverStatus?.status === 'online'
                ? 'Backend: Online'
                : serverStatus?.status === 'checking'
                ? 'Connecting...'
                : 'Backend: Offline'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
