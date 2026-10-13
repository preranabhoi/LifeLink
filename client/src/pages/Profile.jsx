import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  Smartphone,
  Phone,
  Mail,
  QrCode,
  FileText,
  Building,
  Stethoscope,
  Ambulance,
  Lock,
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
  const { currentRole, currentUser, logout, updateIdentityVerificationStatus } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/welcome');
  };

  const identityStatus = currentUser.identityVerificationStatus || 'not_started';
  const isDoctor = currentRole === 'doctor';
  const isParamedic = currentRole === 'paramedic';
  const isPatient = currentRole === 'patient';

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-3 sm:px-0">
      <PageHeader
        title="User Profile & Account"
        subtitle="Manage your authenticated healthcare credentials"
        showBack={false}
      />

      {/* Profile Overview Card */}
      <Card className="p-5 border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-sky-600 via-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-teal-600/20 text-xl font-extrabold shrink-0">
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
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {currentUser.fullName || 'Authenticated User'}
              </h2>
              <Badge
                variant={isDoctor ? 'blue' : isParamedic ? 'amber' : 'teal'}
                size="sm"
                icon={isDoctor ? Stethoscope : isParamedic ? Ambulance : User}
              >
                {currentRole.toUpperCase()}
              </Badge>
              {isDoctor && (
                <Badge
                  variant={currentUser.doctorVerificationStatus === 'verified' ? 'green' : 'amber'}
                  size="sm"
                >
                  {currentUser.doctorVerificationStatus === 'verified'
                    ? 'Verified Practitioner'
                    : 'Pending Administrator Review'}
                </Badge>
              )}
            </div>

            <p className="text-xs font-semibold text-slate-500 font-mono mt-1">
              ID:{' '}
              <strong className="text-slate-800">
                {currentUser.lifeLinkId ||
                  currentUser.badgeNumber ||
                  currentUser.medicalRegistrationNumber ||
                  'N/A'}
              </strong>
            </p>

            <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
              {currentUser.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {currentUser.email}
                </span>
              )}
              {currentUser.mobileNumber && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {currentUser.mobileNumber}
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Role-Specific Actions */}
      {isPatient && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            fullWidth
            onClick={() => navigate('/qr-code')}
            className="flex items-center justify-center gap-1.5"
          >
            <QrCode className="w-4 h-4 text-teal-600" />
            View My QR
          </Button>
          <Button
            variant="outline"
            fullWidth
            onClick={() => navigate('/medical-info')}
            className="flex items-center justify-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-teal-600" />
            Edit Medical Info
          </Button>
        </div>
      )}

      {isDoctor && (
        <Card className="p-4 border border-slate-200 text-xs space-y-2">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <Stethoscope className="w-4 h-4 text-sky-600" />
            Physician License Details
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600">
            <div>
              <span className="text-slate-400">Reg No:</span>{' '}
              <strong className="text-slate-800">{currentUser.medicalRegistrationNumber || 'N/A'}</strong>
            </div>
            <div>
              <span className="text-slate-400">Council:</span>{' '}
              <strong className="text-slate-800">{currentUser.stateMedicalCouncil || 'N/A'}</strong>
            </div>
            <div>
              <span className="text-slate-400">Specialization:</span>{' '}
              <strong className="text-slate-800">{currentUser.specialization || 'General'}</strong>
            </div>
            <div>
              <span className="text-slate-400">Hospital:</span>{' '}
              <strong className="text-slate-800">{currentUser.hospitalName || 'Clinical Center'}</strong>
            </div>
          </div>
        </Card>
      )}

      {isParamedic && (
        <Card className="p-4 border border-slate-200 text-xs space-y-2">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <Ambulance className="w-4 h-4 text-amber-600" />
            Paramedic Credentials
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600">
            <div>
              <span className="text-slate-400">Badge Number:</span>{' '}
              <strong className="text-slate-800">{currentUser.badgeNumber || 'EMS-Active'}</strong>
            </div>
            <div>
              <span className="text-slate-400">Organization:</span>{' '}
              <strong className="text-slate-800">{currentUser.paramedicOrganization || 'Emergency Unit'}</strong>
            </div>
          </div>
        </Card>
      )}

      {/* Demo Identity Verification Card (Compliance & Verification Flow) */}
      <DemoIdentityVerificationCard
        user={currentUser}
        onStatusUpdated={(newStatus) => updateIdentityVerificationStatus(newStatus)}
      />

      {/* Security & Access Guarantee Banner */}
      <Card className="p-4 border border-slate-200 text-xs space-y-1.5 text-slate-600">
        <div className="flex items-center gap-1.5 font-bold text-slate-900">
          <Lock className="w-3.5 h-3.5 text-teal-600" />
          Server-Side Authorization & Audit Trail
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Your account permissions and emergency record access policies are enforced strictly on the server. Every access event is cryptographically audited and visible to patients in their history.
        </p>
      </Card>

      {/* Prominent Logout Button */}
      <div className="pt-2">
        <Button
          id="btn-profile-logout"
          variant="outline"
          size="md"
          fullWidth
          icon={LogOut}
          onClick={() => setShowLogoutModal(true)}
          className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 font-bold"
        >
          Sign Out of LifeLink
        </Button>
      </div>

      {/* Logout Confirmation Modal */}
      <Modal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        title="Sign Out of LifeLink"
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
        Are you sure you want to sign out? Your local session and cached authorization will be cleared immediately.
      </Modal>
    </div>
  );
};

export default Profile;
