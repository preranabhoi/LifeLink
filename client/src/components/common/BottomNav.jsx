import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  QrCode,
  ScanLine,
  FileText,
  User,
  History,
  Stethoscope,
  Ambulance,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const BottomNav = () => {
  const { currentRole, isAuthenticated } = useAuth();
  const location = useLocation();

  // Hide bottom nav on welcome, login, emergency resolution, or lock-screen mode
  if (
    ['/', '/login', '/welcome'].includes(location.pathname) ||
    location.pathname.startsWith('/emergency/') ||
    location.search.includes('lockscreen=true') ||
    !isAuthenticated
  ) {
    return null;
  }

  const isDoctor = currentRole === 'doctor';
  const isParamedic = currentRole === 'paramedic';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-lg safe-bottom">
      <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-around">
        {/* Tab 1: Home / Dashboard */}
        <NavLink
          to={
            isDoctor
              ? '/doctor-dashboard'
              : isParamedic
              ? '/paramedic-scan'
              : '/patient-dashboard'
          }
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-teal-600 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <Home className="w-5 h-5" />
          <span>{isDoctor || isParamedic ? 'Dashboard' : 'Home'}</span>
        </NavLink>

        {/* Tab 2: Primary Action (My QR for Patient, Scan QR for Doctor/Paramedic) */}
        {isDoctor || isParamedic ? (
          <NavLink
            to="/scan"
            className="flex flex-col items-center -mt-5 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 via-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-teal-600/30 group-hover:scale-105 transition-transform">
              <ScanLine className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold text-teal-800 mt-1">
              Scan QR
            </span>
          </NavLink>
        ) : (
          <NavLink
            to="/qr-code"
            className="flex flex-col items-center -mt-5 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 via-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-teal-600/30 group-hover:scale-105 transition-transform">
              <QrCode className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold text-teal-800 mt-1">
              My QR
            </span>
          </NavLink>
        )}

        {/* Tab 3: Medical Info (Patient) or Recent Authorized Access / Audit Trail (Doctor/Paramedic) */}
        {isDoctor || isParamedic ? (
          <NavLink
            to="/audit-trail"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
                isActive ? 'text-teal-600 font-bold' : 'text-slate-500 hover:text-slate-800'
              }`
            }
          >
            <History className="w-5 h-5" />
            <span>Recent Access</span>
          </NavLink>
        ) : (
          <NavLink
            to="/medical-info"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
                isActive ? 'text-teal-600 font-bold' : 'text-slate-500 hover:text-slate-800'
              }`
            }
          >
            <FileText className="w-5 h-5" />
            <span>Medical Info</span>
          </NavLink>
        )}

        {/* Tab 4: Profile */}
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-teal-600 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <User className="w-5 h-5" />
          <span>Profile</span>
        </NavLink>
      </div>
    </nav>
  );
};

export default BottomNav;
