import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  LogOut,
  Sparkles,
  Smartphone,
  Phone,
  Mail,
  RefreshCw,
  CheckCircle2,
  Info,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import Modal from '../components/common/Modal';
import DemoIdentityVerificationCard from '../components/common/DemoIdentityVerificationCard';
import { useAuth } from '../context/AuthContext';

export const Profile = () => {
  const navigate = useNavigate();
  const { currentRole, currentUser, switchRole, logout, updateIdentityVerificationStatus } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const identityStatus = currentUser.identityVerificationStatus || 'not_started';

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-20 px-2 sm:px-0">
      <PageHeader
        title="User Profile & Settings"
        subtitle="Manage active session and identity verification"
        showBack={false}
      />

      {/* Profile Overview Card */}
      <Card className="p-5 border border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 text-white flex items-center justify-center shadow-lg shadow-lifelink-600/20 text-xl font-extrabold shrink-0">
            {currentUser.fullName
              ? currentUser.fullName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .substring(0, 2)
              : 'LL'}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-slate-900 truncate">
                {currentUser.fullName}
              </h2>
              <Badge
                variant={
                  currentRole === 'doctor'
                    ? 'green'
                    : currentRole === 'paramedic'
                    ? 'amber'
                    : 'blue'
                }
                size="sm"
                icon={ShieldCheck}
              >
                {currentRole.toUpperCase()}
              </Badge>
              <Badge
                variant={
                  identityStatus === 'demo_verified'
                    ? 'green'
                    : identityStatus === 'pending_review'
                    ? 'blue'
                    : 'amber'
                }
                size="sm"
              >
                {identityStatus === 'demo_verified'
                  ? 'Identity: Demo Verified (Prototype)'
                  : identityStatus === 'pending_review'
                  ? 'Identity: Pending Review'
                  : 'Identity: Not Started'}
              </Badge>
            </div>
            <p className="text-xs font-semibold text-slate-500 font-mono mt-0.5">
              ID: {currentUser.lifeLinkId || currentUser.badgeNumber || currentUser.medicalRegistrationNumber}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{currentUser.email || 'user@lifelink.app'}</span>
            </p>
          </div>
        </div>
      </Card>

      {/* Demo Identity Verification Card (Compliance & Verification Flow) */}
      <DemoIdentityVerificationCard
        user={currentUser}
        onStatusUpdated={(newStatus) => updateIdentityVerificationStatus(newStatus)}
      />

      {/* Switch Persona / Role for Instant Testing */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Sparkles className="w-4 h-4 text-lifelink-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Quick Persona Switcher (Demo Mode)
          </h3>
        </div>

        <Card className="p-4 border border-slate-200 space-y-2">
          <p className="text-xs text-slate-500">
            Switch between LifeLink personas instantly without re-logging:
          </p>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                switchRole('patient');
                navigate('/patient-dashboard');
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                currentRole === 'patient'
                  ? 'border-lifelink-500 bg-lifelink-50 text-lifelink-700 shadow-sm'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
              }`}
            >
              Patient Portal
            </button>

            <button
              type="button"
              onClick={() => {
                switchRole('doctor');
                navigate('/doctor-dashboard');
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                currentRole === 'doctor'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
              }`}
            >
              Doctor Portal
            </button>

            <button
              type="button"
              onClick={() => {
                switchRole('paramedic');
                navigate('/paramedic-scan');
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                currentRole === 'paramedic'
                  ? 'border-amber-500 bg-amber-50 text-amber-700 shadow-sm'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
              }`}
            >
              Paramedic Portal
            </button>
          </div>
        </Card>
      </div>

      {/* Safety & Compliance Notice (Rule 10) */}
      <Card className="p-4 border border-amber-200 bg-amber-50/60 space-y-1.5">
        <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Simulation Mode Compliance</span>
        </div>
        <p className="text-[11px] text-amber-800 leading-relaxed">
          This demo operates with simulated identity verification. Real UIDAI/Aadhaar integration is not performed. All data is mock-generated.
        </p>
      </Card>

      {/* Logout Action */}
      <div className="pt-2">
        <Button
          variant="outline"
          size="md"
          fullWidth
          icon={LogOut}
          onClick={() => setShowLogoutModal(true)}
          className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
        >
          Sign Out of LifeLink
        </Button>
      </div>

      {/* Logout Confirmation Modal */}
      <Modal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        title="Sign Out"
        type="warning"
        primaryAction={{
          label: 'Yes, Sign Out',
          variant: 'emergency',
          onClick: handleLogout,
        }}
        secondaryAction={{
          label: 'Stay Signed In',
          onClick: () => setShowLogoutModal(false),
        }}
      >
        Are you sure you want to sign out? You will return to the login screen.
      </Modal>
    </div>
  );
};

export default Profile;
