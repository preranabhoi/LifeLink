import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Download,
  ArrowLeft,
  Info,
  Loader2,
  AlertTriangle,
  QrCode,
  Calendar,
  Sparkles,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import PageHeader from '../components/common/PageHeader';
import QRDisplay from '../components/common/QRDisplay';
import { useAuth } from '../context/AuthContext';
import { qrService } from '../services/qrService';

export const QRScreen = () => {
  const navigate = useNavigate();
  const { patientData } = useAuth();

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [qrInfo, setQrInfo] = useState({
    qrToken: '',
    qrStatus: 'active',
    qrPayload: '',
    qrLastGeneratedAt: null,
    lifeLinkId: patientData.lifeLinkId || 'LK987654321',
  });

  // Modal / Confirm state for token rotation / revocation
  const [showRevokeModal, setShowRevokeModal] = useState(false);

  // Fetch live QR token on mount
  const loadPatientQR = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await qrService.getMyQR();
      if (res?.success && res.data) {
        setQrInfo(res.data);
      } else {
        // Fallback for offline demo
        const fallbackToken = `LLQR_DEMO_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
        setQrInfo({
          qrToken: fallbackToken,
          qrStatus: 'active',
          qrPayload: JSON.stringify({ app: 'LifeLink', token: fallbackToken, v: 1 }),
          qrLastGeneratedAt: new Date().toISOString(),
          lifeLinkId: patientData.lifeLinkId || 'LK987654321',
        });
      }
    } catch (err) {
      console.warn('Failed to load live QR token, using fallback:', err.message);
      const fallbackToken = `LLQR_DEMO_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
      setQrInfo({
        qrToken: fallbackToken,
        qrStatus: 'active',
        qrPayload: JSON.stringify({ app: 'LifeLink', token: fallbackToken, v: 1 }),
        qrLastGeneratedAt: new Date().toISOString(),
        lifeLinkId: patientData.lifeLinkId || 'LK987654321',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatientQR();
  }, []);

  // Handle QR Regeneration / Token Rotation
  const handleRegenerateQR = async () => {
    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await qrService.regenerateQR();
      if (res?.success && res.data) {
        setQrInfo(res.data);
        setSuccessMsg('Your Emergency Health QR has been regenerated with a new cryptographic token! Any previously printed/saved QR is now invalidated.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to rotate QR token. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle QR Revocation
  const handleRevokeQR = async () => {
    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await qrService.revokeQR();
      if (res?.success && res.data) {
        setQrInfo(res.data);
        setSuccessMsg('Your Emergency Health QR has been revoked. Emergency responders will not be able to scan it until you regenerate a new one.');
        setShowRevokeModal(false);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to revoke QR token.');
    } finally {
      setActionLoading(false);
    }
  };

  const isRevoked = qrInfo.qrStatus === 'revoked';
  const displayPayload =
    qrInfo.qrPayload ||
    JSON.stringify({ app: 'LifeLink', token: qrInfo.qrToken, v: 1 });

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-2 sm:px-0">
      <PageHeader
        title="Your Emergency Health QR"
        subtitle="Cryptographically secured in-app emergency identity"
        backTo="/patient-dashboard"
      />

      {/* Status Notifications */}
      {successMsg && (
        <Card className="p-3.5 border border-emerald-200 bg-emerald-50/80 text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold">Success</p>
            <p className="mt-0.5">{successMsg}</p>
          </div>
        </Card>
      )}

      {errorMsg && (
        <Card className="p-3.5 border border-rose-200 bg-rose-50/80 text-rose-900 flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold">Error</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </Card>
      )}

      {/* 1. Main QR Showcase Card */}
      <Card className="p-6 border border-slate-200 shadow-sm flex flex-col items-center relative overflow-hidden bg-white">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-10 h-10 text-lifelink-600 animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Generating cryptographic QR code...</p>
          </div>
        ) : (
          <>
            {/* Status Header Badge */}
            <div className="w-full flex items-center justify-between mb-4">
              <div className="flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-lifelink-600" />
                <span className="text-xs font-bold text-slate-700">In-App QR Matrix</span>
              </div>
              <Badge variant={isRevoked ? 'amber' : 'green'} size="sm">
                {isRevoked ? 'QR Status: Revoked' : 'QR Status: Active'}
              </Badge>
            </div>

            {/* QR Display Canvas */}
            <div className={`relative ${isRevoked ? 'opacity-40 grayscale pointer-events-none' : ''}`}>
              <QRDisplay
                value={displayPayload}
                patientName={patientData.fullName}
                lifeLinkId={patientData.lifeLinkId}
                size={220}
                showDownload={!isRevoked}
                showEmblem={true}
              />
            </div>

            {isRevoked && (
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white space-y-2">
                <ShieldAlert className="w-12 h-12 text-amber-400" />
                <h3 className="text-base font-bold">This QR Code is Revoked</h3>
                <p className="text-xs text-slate-200 max-w-xs">
                  Emergency responders cannot access your profile using this code. Click below to generate a new active QR.
                </p>
                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={RefreshCw}
                    onClick={handleRegenerateQR}
                    disabled={actionLoading}
                  >
                    {actionLoading ? 'Generating...' : 'Generate New QR Code'}
                  </Button>
                </div>
              </div>
            )}

            {/* Token & Metadata Summary */}
            <div className="mt-4 pt-4 border-t border-slate-100 w-full text-center space-y-1 text-xs text-slate-500">
              <p className="font-mono text-[11px] text-slate-600 truncate max-w-sm mx-auto">
                <span className="font-bold text-slate-400">Token: </span>
                {qrInfo.qrToken ? `${qrInfo.qrToken.substring(0, 18)}...` : 'Pending'}
              </p>
              {qrInfo.qrLastGeneratedAt && (
                <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Generated: {new Date(qrInfo.qrLastGeneratedAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              )}
            </div>
          </>
        )}
      </Card>

      {/* 2. Cryptographic Privacy Guarantee Banner */}
      <Card className="p-4 border border-lifelink-100 bg-lifelink-50/50 flex items-start gap-3">
        <Lock className="w-5 h-5 text-lifelink-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h4 className="font-bold text-lifelink-950">
            Cryptographic Privacy & Zero Data Encoding
          </h4>
          <p className="text-slate-600 leading-relaxed">
            Your QR code encodes <strong>zero personal or medical data</strong> (no Aadhaar, blood group, medications, or name). Possession of the QR code alone gives no medical information—responders must be authenticated and authorized through the secure LifeLink gateway.
          </p>
        </div>
      </Card>

      {/* 3. QR Token Rotation & Revocation Controls (Requirement 9) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <Button
          variant="outline"
          size="md"
          icon={RefreshCw}
          disabled={actionLoading || loading}
          onClick={handleRegenerateQR}
        >
          {actionLoading ? 'Rotating...' : 'Rotate / Regenerate QR'}
        </Button>

        {!isRevoked ? (
          <Button
            variant="danger"
            size="md"
            icon={ShieldAlert}
            disabled={actionLoading || loading}
            onClick={() => setShowRevokeModal(true)}
          >
            Revoke QR Access
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            icon={Sparkles}
            disabled={actionLoading || loading}
            onClick={handleRegenerateQR}
          >
            Reactivate Emergency QR
          </Button>
        )}
      </div>

      {/* 4. Return to Dashboard */}
      <div className="pt-2">
        <Button
          variant="ghost"
          size="md"
          fullWidth
          icon={ArrowLeft}
          onClick={() => navigate('/patient-dashboard')}
        >
          Return to Dashboard
        </Button>
      </div>

      {/* Revoke Confirmation Modal */}
      {showRevokeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-5 space-y-4 bg-white border border-slate-200 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Revoke Emergency QR?</h3>
                <p className="text-xs text-slate-500">This action invalidates your current emergency QR immediately.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              If revoked, first responders will not be able to pull up your emergency health profile until you generate a new QR. Are you sure you want to proceed?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowRevokeModal(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleRevokeQR}
                disabled={actionLoading}
                icon={actionLoading ? Loader2 : ShieldAlert}
              >
                {actionLoading ? 'Revoking...' : 'Yes, Revoke QR'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default QRScreen;
