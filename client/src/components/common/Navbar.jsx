import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HeartPulse,
  User,
  Stethoscope,
  Ambulance,
  Shield,
  Download,
  LogOut,
  LogIn,
  Settings,
  Globe,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getBaseUrl } from '../../services/api';

export const Navbar = ({
  serverStatus,
  onRefreshHealth,
  isCheckingHealth,
  isInstallable = false,
  onInstallApp,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentRole, currentUser, isAuthenticated, logout } = useAuth();

  const [showConfigModal, setShowConfigModal] = useState(false);
  const [customApiUrl, setCustomApiUrl] = useState(
    () => localStorage.getItem('lifelink_api_base_url') || ''
  );
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isLockScreen = location.search.includes('lockscreen=true');
  if (isLockScreen) return null;

  const isDbConnected = serverStatus?.db?.isConnected;

  const handleSaveApiUrl = (e) => {
    e.preventDefault();
    if (customApiUrl.trim()) {
      let clean = customApiUrl.trim().replace(/\/+$/, '');
      if ((clean.startsWith('http://') || clean.startsWith('https://')) && !clean.endsWith('/api')) {
        clean = `${clean}/api`;
      }
      localStorage.setItem('lifelink_api_base_url', clean);
      setCustomApiUrl(clean);
    } else {
      localStorage.removeItem('lifelink_api_base_url');
      setCustomApiUrl('');
    }
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setShowConfigModal(false);
    }, 1200);
    onRefreshHealth();
  };

  const handleResetApiUrl = () => {
    localStorage.removeItem('lifelink_api_base_url');
    setCustomApiUrl('');
    onRefreshHealth();
  };

  const handleLogout = () => {
    logout();
    navigate('/welcome');
  };

  const getRoleBadge = () => {
    if (currentRole === 'doctor') {
      return {
        label: 'Doctor',
        icon: Stethoscope,
        color: 'bg-sky-50 text-sky-700 border-sky-200',
      };
    }
    if (currentRole === 'paramedic') {
      return {
        label: 'Paramedic',
        icon: Ambulance,
        color: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    }
    if (currentRole === 'admin') {
      return {
        label: 'Admin',
        icon: Shield,
        color: 'bg-purple-50 text-purple-700 border-purple-200',
      };
    }
    return {
      label: 'Patient',
      icon: User,
      color: 'bg-teal-50 text-teal-700 border-teal-200',
    };
  };

  const roleBadge = getRoleBadge();
  const RoleIcon = roleBadge.icon;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Team Name */}
        <Link to="/welcome" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-lifelink-600 flex items-center justify-center text-white shadow-md shadow-lifelink-600/20 group-hover:scale-105 transition-transform">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-lifelink-600">
                LifeLink
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-sky-50 text-lifelink-700 border border-sky-100">
                LifeSync
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
              Emergency Medical Access
            </p>
          </div>
        </Link>

        {/* Right side: Authenticated User Badge & Status Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* User status */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors ${roleBadge.color}`}
              >
                <RoleIcon className="w-3.5 h-3.5" />
                <span className="max-w-[120px] truncate hidden sm:inline">
                  {currentUser?.fullName || roleBadge.label}
                </span>
                <span className="sm:hidden">{roleBadge.label}</span>
              </Link>
              <button
                type="button"
                id="btn-navbar-logout"
                onClick={handleLogout}
                title="Sign out of LifeLink"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-600 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <Link
              to="/welcome"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-sm shadow-teal-600/20 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </Link>
          )}

          {/* Install PWA Button */}
          {isInstallable && (
            <button
              onClick={onInstallApp}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-xs transition-colors"
              title="Install LifeLink PWA"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          {/* Database & Backend Status indicator */}
          <button
            id="btn-backend-settings"
            onClick={() => setShowConfigModal(true)}
            title="Click to configure backend API or view database status"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                serverStatus?.status === 'online'
                  ? 'bg-emerald-500 animate-pulse'
                  : serverStatus?.status === 'checking'
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
              }`}
            />
            <span className="text-[11px] text-slate-700 hidden md:inline">
              {serverStatus?.status === 'online' ? 'API: Live' : 'API: Offline'}
            </span>
            <span className="text-slate-300 hidden md:inline">|</span>
            <span
              className={`w-2 h-2 rounded-full hidden md:inline-block ${
                isDbConnected ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            <span className="text-[11px] text-slate-700 hidden md:inline">
              {isDbConnected ? 'DB: Ready' : 'DB: Decoupled'}
            </span>
            <Settings className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 ml-0.5" />
          </button>
        </div>
      </div>

      {/* Backend API Configuration Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-teal-400" />
                <h3 className="font-bold text-base">Backend API Server Settings</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSaveApiUrl} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Active Backend URL
                </label>
                <div className="px-3 py-2 bg-slate-100 rounded-lg text-xs font-mono text-slate-800 break-all select-all flex items-center justify-between">
                  <span>{getBaseUrl()}</span>
                  <span
                    className={`ml-2 px-2 py-0.5 rounded text-[10px] font-bold ${
                      serverStatus?.status === 'online'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {serverStatus?.status === 'online' ? 'Connected' : 'Unreachable'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="custom-api-input" className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Custom Render Backend URL
                </label>
                <input
                  id="custom-api-input"
                  type="url"
                  placeholder="https://your-lifelink-backend.onrender.com"
                  value={customApiUrl}
                  onChange={(e) => setCustomApiUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent font-mono"
                />
                <p className="text-[11px] text-slate-500">
                  Paste your live Render backend URL (e.g.{' '}
                  <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">
                    https://lifelink-backend.onrender.com
                  </code>
                  ). It is saved immediately on this phone/device without needing to redeploy Vercel!
                </p>
              </div>

              {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Backend URL saved! Probing live server connection...</span>
                </div>
              )}

              {/* Status notice box */}
              <div className="bg-sky-50 border border-sky-100 rounded-xl p-3 text-xs text-sky-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-sky-600 animate-spin" />
                  <span>Render Free Tier Notice:</span>
                </div>
                <p className="text-[11px] text-sky-800 leading-relaxed">
                  Free Render backends spin down when inactive and take 30-50 seconds to wake up.
                  If registration or login takes a moment, please wait for the server to wake up.
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleResetApiUrl}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Reset to Default
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRefreshHealth()}
                    disabled={isCheckingHealth}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isCheckingHealth ? 'animate-spin' : ''}`} />
                    <span>Ping</span>
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm transition-colors cursor-pointer"
                  >
                    Save & Test
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
