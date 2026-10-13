import React from 'react';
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
  const { currentRole, currentUser, isAuthenticated, logout } = useAuth();

  const isLockScreen = location.search.includes('lockscreen=true');
  if (isLockScreen) return null;

  const isDbConnected = serverStatus?.db?.isConnected;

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
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 via-teal-600 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Life<span className="text-teal-600">Link</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-100">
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
            onClick={onRefreshHealth}
            disabled={isCheckingHealth}
            title="Click to re-probe backend API & MongoDB status"
            className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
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
              {serverStatus?.status === 'online' ? 'API: Live' : 'API: Reconnecting'}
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
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
