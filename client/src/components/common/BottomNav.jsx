import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, QrCode, ScanLine, Clock, User, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const BottomNav = () => {
  const { currentRole } = useAuth();
  const location = useLocation();

  // Hide bottom nav on welcome, login, or lock-screen mode
  if (['/', '/login', '/welcome'].includes(location.pathname) || location.search.includes('lockscreen=true')) {
    return null;
  }

  const isDoctor = currentRole === 'doctor';
  const isParamedic = currentRole === 'paramedic';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-lg">
      <div className="max-w-md mx-auto px-6 h-16 flex items-center justify-around">
        {/* Tab 1: Dashboard */}
        <NavLink
          to={isDoctor ? '/doctor-dashboard' : isParamedic ? '/paramedic-scan' : '/patient-dashboard'}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-lifelink-600' : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <Home className="w-5 h-5" />
          <span>Dashboard</span>
        </NavLink>

        {/* Tab 2: Main Action (QR View for patient, QR Scan for doctor/paramedic) */}
        {isDoctor || isParamedic ? (
          <NavLink
            to="/scan"
            className={({ isActive }) =>
              `flex flex-col items-center -mt-5 group`
            }
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 text-white flex items-center justify-center shadow-lg shadow-lifelink-600/30 group-hover:scale-105 transition-transform">
              <ScanLine className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold text-lifelink-700 mt-1">
              Scan QR
            </span>
          </NavLink>
        ) : (
          <NavLink
            to="/qr-code"
            className={({ isActive }) =>
              `flex flex-col items-center -mt-5 group`
            }
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 text-white flex items-center justify-center shadow-lg shadow-lifelink-600/30 group-hover:scale-105 transition-transform">
              <QrCode className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold text-lifelink-700 mt-1">
              My QR
            </span>
          </NavLink>
        )}

        {/* Tab 3: Medical / Audit */}
        <NavLink
          to={isDoctor ? '/access-result' : '/medical-info'}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-lifelink-600' : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <Clock className="w-5 h-5" />
          <span>{isDoctor ? 'Patient Info' : 'Medical Info'}</span>
        </NavLink>

        {/* Tab 4: Profile */}
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-lifelink-600' : 'text-slate-500 hover:text-slate-800'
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
