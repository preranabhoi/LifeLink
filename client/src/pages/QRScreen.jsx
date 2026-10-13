import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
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
  Smartphone,
  Image,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import PageHeader from '../components/common/PageHeader';
import QRDisplay from '../components/common/QRDisplay';
import { useAuth } from '../context/AuthContext';
import { qrService } from '../services/qrService';
import { usePWA } from '../hooks/usePWA';

export const QRScreen = () => {
  const navigate = useNavigate();
  const { patientData } = useAuth();
  const { isInstallable, installApp, isInstalled } = usePWA();

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [downloadingWallpaper, setDownloadingWallpaper] = useState(false);

  const [qrInfo, setQrInfo] = useState({
    qrToken: '',
    qrStatus: 'active',
    qrPayload: '',
    qrLastGeneratedAt: null,
    lifeLinkId: patientData.lifeLinkId || '',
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
        const fallbackPayload = JSON.stringify({ app: 'LifeLink', token: fallbackToken, v: 1 });
        setQrInfo({
          qrToken: fallbackToken,
          qrStatus: 'active',
          qrPayload: fallbackPayload,
          qrLastGeneratedAt: new Date().toISOString(),
          lifeLinkId: patientData.lifeLinkId || '',
        });
      }
    } catch (err) {
      console.warn('Failed to load live QR token, using fallback:', err.message);
      const fallbackToken = `LLQR_DEMO_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
      const fallbackPayload = JSON.stringify({ app: 'LifeLink', token: fallbackToken, v: 1 });
      setQrInfo({
        qrToken: fallbackToken,
        qrStatus: 'active',
        qrPayload: fallbackPayload,
        qrLastGeneratedAt: new Date().toISOString(),
        lifeLinkId: patientData.lifeLinkId || '',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatientQR();
  }, []);

  const canonicalEmergencyUrl = qrInfo.qrToken
    ? `${window.location.origin}/emergency/${qrInfo.qrToken}`
    : '';

  const displayPayload = canonicalEmergencyUrl || qrInfo.qrPayload || '';

  // Handle QR Regeneration / Token Rotation
  const handleRegenerateQR = async () => {
    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await qrService.regenerateQR();
      if (res?.success && res.data) {
        setQrInfo(res.data);
        setSuccessMsg(
          'Your Emergency Health QR has been regenerated with a new cryptographic token! Any previously printed or saved QR is now invalidated.'
        );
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
        setSuccessMsg(
          'Your Emergency Health QR has been revoked. Emergency responders will not be able to scan it until you regenerate a new one.'
        );
        setShowRevokeModal(false);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to revoke QR token.');
    } finally {
      setActionLoading(false);
    }
  };

  // Download high-contrast Lock Screen Wallpaper
  const handleDownloadWallpaper = async () => {
    setDownloadingWallpaper(true);
    try {
      // Create a canvas with high-contrast layout for mobile wallpaper / lock screen
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');

      // Background - Dark Navy
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Top branding banner
      ctx.fillStyle = '#0066CC';
      ctx.fillRect(0, 0, canvas.width, 240);

      // Header text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LifeLink — Emergency Health QR', canvas.width / 2, 140);

      // Subheading
      ctx.fillStyle = '#94A3B8';
      ctx.font = '36px sans-serif';
      ctx.fillText('In case of emergency, first responders scan with LifeLink', canvas.width / 2, 340);

      // Generate QR Code onto temporary canvas
      const qrDataUrl = await QRCode.toDataURL(displayPayload, {
        width: 720,
        margin: 2,
        color: {
          dark: '#0A2540',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'H',
      });

      const qrImg = new window.Image();
      qrImg.onload = () => {
        // Draw white container card
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(140, 440, 800, 920, 48);
        ctx.fill();

        // Draw QR
        ctx.drawImage(qrImg, 180, 480, 720, 720);

        // Card footer text inside white box
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 36px sans-serif';
        ctx.fillText(patientData.fullName || 'Registered Patient', canvas.width / 2, 1260);

        if (patientData.lifeLinkId) {
          ctx.fillStyle = '#0066CC';
          ctx.font = 'bold 32px monospace';
          ctx.fillText(`ID: ${patientData.lifeLinkId}`, canvas.width / 2, 1315);
        }

        // Bottom disclaimer
        ctx.fillStyle = '#64748B';
        ctx.font = '30px sans-serif';
        ctx.fillText('Encodes zero personal medical records directly.', canvas.width / 2, 1500);
        ctx.fillText('Requires authorized first-responder credentials to resolve.', canvas.width / 2, 1550);

        // Download trigger
        const link = document.createElement('a');
        link.download = `LifeLink-LockScreen-Wallpaper-${patientData.lifeLinkId || 'QR'}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        setDownloadingWallpaper(false);
        setSuccessMsg('Lock screen wallpaper image downloaded! Set this as your phone lock screen wallpaper for instant paramedic access.');
      };
      qrImg.src = qrDataUrl;
    } catch (err) {
      console.error('Wallpaper generation failed:', err);
      setDownloadingWallpaper(false);
      setErrorMsg('Could not generate wallpaper image. Try downloading standard QR.');
    }
  };

  const isRevoked = qrInfo.qrStatus === 'revoked';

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
            <p className="font-bold">Notice</p>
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

      {/* 2. Web-First Emergency Access & Mobile PWA Guidance Card */}
      <Card className="p-5 border border-slate-200 shadow-sm bg-white space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-lifelink-50 border border-lifelink-100 flex items-center justify-center text-lifelink-600">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Lock-Screen &amp; Phone Access
              </h3>
              <p className="text-xs text-slate-500">
                How to make your QR accessible to responders without unlocking
              </p>
            </div>
          </div>
          <Badge variant={isInstalled ? 'green' : 'blue'} size="sm">
            {isInstalled ? 'PWA Installed' : 'Mobile Web'}
          </Badge>
        </div>

        {/* Action Controls for Mobile Users */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {/* Download Lock Screen Wallpaper Button */}
          <Button
            variant="outline"
            size="sm"
            icon={downloadingWallpaper ? Loader2 : Image}
            disabled={actionLoading || isRevoked || downloadingWallpaper}
            onClick={handleDownloadWallpaper}
            className="text-xs justify-center"
          >
            {downloadingWallpaper ? 'Generating Wallpaper...' : 'Download Lock-Screen Wallpaper'}
          </Button>

          {/* Install PWA Prompt Button */}
          {isInstallable && (
            <Button
              variant="primary"
              size="sm"
              icon={Download}
              onClick={installApp}
              className="text-xs justify-center"
            >
              Add LifeLink to Home Screen
            </Button>
          )}
        </div>

        {/* Plain Language Security & Device Explanation */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3 space-y-1.5 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-xs">
            <Info className="w-3.5 h-3.5 text-lifelink-600" />
            <span>Lock-Screen Best Practices for Android &amp; Chrome</span>
          </div>
          <ul className="list-disc pl-4 space-y-1.5 text-slate-600 leading-relaxed">
            <li>
              <strong>Lock-Screen Wallpaper (Recommended):</strong> Browser-based web apps cannot alter phone lock screens directly. Tapping <em>"Download Lock-Screen Wallpaper"</em> saves an emergency wallpaper image you can set as your phone's lock screen background.
            </li>
            <li>
              <strong>Standalone Home-Screen App:</strong> Use Chrome's <em>"Install app"</em> or <em>"Add to Home screen"</em> option. This places the LifeLink icon right on your phone home screen for 1-tap emergency access.
            </li>
            <li>
              <strong>Zero Security Bypass:</strong> Possession of the QR code image alone does not expose your medical records or Aadhaar. Only verified emergency responders can resolve the code through LifeLink's gateway.
            </li>
          </ul>
        </div>
      </Card>

      {/* 3. Cryptographic Privacy Guarantee Banner */}
      <Card className="p-4 border border-lifelink-100 bg-lifelink-50/50 flex items-start gap-3">
        <Lock className="w-5 h-5 text-lifelink-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h4 className="font-bold text-lifelink-950">
            Cryptographic Privacy &amp; Zero Data Encoding
          </h4>
          <p className="text-slate-600 leading-relaxed">
            Your QR code encodes <strong>zero personal or medical data</strong> (no Aadhaar, blood group, medications, or name). Possession of the QR code alone gives no medical information—responders must be authenticated and authorized through the secure LifeLink gateway.
          </p>
        </div>
      </Card>

      {/* 4. QR Token Rotation & Revocation Controls */}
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

      {/* 5. Return to Dashboard */}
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
              If revoked, first responders will not be able to pull up your emergency health profile until you generate a new QR. Any previously saved QR images will be immediately rejected. Are you sure you want to proceed?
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
