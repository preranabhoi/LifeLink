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
  Flashlight,
  Camera,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import PageHeader from '../components/common/PageHeader';
import QRDisplay from '../components/common/QRDisplay';
import { useAuth } from '../context/AuthContext';
import { qrService } from '../services/qrService';
import { usePWA } from '../hooks/usePWA';
import PWAInstallBanner from '../components/common/PWAInstallBanner';

export const QRScreen = () => {
  const navigate = useNavigate();
  const { patientData } = useAuth();
  const { isInstallable, installApp, isInstalled } = usePWA();

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [downloadingWallpaper, setDownloadingWallpaper] = useState(false);
  const [viewMode, setViewMode] = useState('in_app'); // 'in_app' | 'lock_screen'

  const [qrInfo, setQrInfo] = useState({
    isComplete: false,
    missingFields: [],
    qrToken: '',
    qrStatus: 'uninitialized',
    qrPayload: '',
    qrLastGeneratedAt: null,
    lifeLinkId: patientData.lifeLinkId || '',
  });

  const [showRevokeModal, setShowRevokeModal] = useState(false);

  // Fetch live QR status and profile completeness from backend
  const loadPatientQR = async () => {
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await qrService.getMyQR();
      if (res?.success && res.data) {
        setQrInfo({
          ...res.data,
          lifeLinkId: patientData.lifeLinkId || res.data.lifeLinkId || '',
        });
      } else {
        setQrInfo((prev) => ({
          ...prev,
          isComplete: false,
          missingFields: ['Blood Group', 'Emergency Contact'],
        }));
      }
    } catch (err) {
      console.warn('Failed to load live QR status:', err.message);
      setErrorMsg(err.message || 'Could not verify medical profile completeness.');
      setQrInfo((prev) => ({
        ...prev,
        isComplete: false,
        missingFields: ['Blood Group', 'Emergency Contact'],
      }));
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

  // Handle Initial QR Generation (Only callable when profile is complete)
  const handleGenerateQR = async () => {
    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await qrService.generateQR();
      if (res?.success && res.data) {
        setQrInfo({
          ...res.data,
          lifeLinkId: patientData.lifeLinkId || '',
        });
        setSuccessMsg('Your LifeLink Health QR has been generated successfully!');
      } else {
        throw new Error(res?.message || 'Failed to generate QR code.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not generate QR code. Please ensure required medical fields are saved.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle QR Regeneration / Token Rotation
  const handleRegenerateQR = async () => {
    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await qrService.regenerateQR();
      if (res?.success && res.data) {
        setQrInfo({
          ...res.data,
          lifeLinkId: patientData.lifeLinkId || '',
        });
        setSuccessMsg(
          'Your Emergency Health QR has been regenerated with a new cryptographic token!'
        );
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to rotate QR token. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Download high-contrast Lock Screen Wallpaper
  const handleDownloadWallpaper = async () => {
    setDownloadingWallpaper(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');

      // Dark background gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#0F172A');
      gradient.addColorStop(0.5, '#1E293B');
      gradient.addColorStop(1, '#020617');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Top banner
      ctx.fillStyle = '#0066CC';
      ctx.fillRect(0, 0, canvas.width, 220);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 60px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LifeLink — Emergency Health QR', canvas.width / 2, 140);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '36px sans-serif';
      ctx.fillText('Tap for Emergency Access • First Responders Scan', canvas.width / 2, 340);

      // Draw QR Code onto canvas
      const qrDataUrl = await QRCode.toDataURL(displayPayload, {
        width: 720,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      });

      const qrImg = new window.Image();
      qrImg.onload = () => {
        // Container Card
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(140, 480, 800, 920, [32]);
        ctx.fill();

        // Draw QR
        ctx.drawImage(qrImg, 180, 520, 720, 720);

        // Name & ID
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 44px sans-serif';
        ctx.fillText(patientData.fullName || 'Registered Patient', canvas.width / 2, 1300);

        ctx.fillStyle = '#0066CC';
        ctx.font = 'bold 36px monospace';
        ctx.fillText(`LifeLink ID: ${patientData.lifeLinkId || 'LK987654321'}`, canvas.width / 2, 1360);

        // Footer disclaimer
        ctx.fillStyle = '#94A3B8';
        ctx.font = '28px sans-serif';
        ctx.fillText('In emergency, first responders scan with any phone camera or LifeLink.', canvas.width / 2, 1550);

        const link = document.createElement('a');
        link.download = `LifeLink-LockScreen-${patientData.lifeLinkId || 'QR'}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        setDownloadingWallpaper(false);
        setSuccessMsg('Lock screen wallpaper downloaded successfully!');
      };
      qrImg.src = qrDataUrl;
    } catch (err) {
      setDownloadingWallpaper(false);
      setErrorMsg('Could not generate wallpaper image. Try downloading standard QR.');
    }
  };

  const isRevoked = qrInfo.qrStatus === 'revoked';

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-3 sm:px-0">
      {/* Top Header matching Image 1 Screen 3 */}
      <PageHeader
        title={viewMode === 'lock_screen' ? 'Lock-Screen QR' : 'Your Health QR is Ready'}
        backTo="/patient-dashboard"
      />

      {/* PWA Install Button on QR Screen */}
      <PWAInstallBanner
        title="Install LifeLink App"
        description="Save your Health QR directly to home screen for offline emergency scanning"
      />

      {/* Mode Switcher Tabs */}
      <div className="p-1 bg-slate-200/80 rounded-xl grid grid-cols-2 gap-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setViewMode('in_app')}
          className={`py-2 rounded-lg transition-all ${
            viewMode === 'in_app'
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          In-App Health QR
        </button>
        <button
          type="button"
          onClick={() => setViewMode('lock_screen')}
          className={`py-2 rounded-lg transition-all ${
            viewMode === 'lock_screen'
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Lock-Screen Simulation
        </button>
      </div>

      {/* Notifications */}
      {successMsg && (
        <Card className="p-3 border border-emerald-200 bg-emerald-50 text-emerald-900 flex items-start gap-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </Card>
      )}

      {errorMsg && (
        <Card className="p-3 border border-red-200 bg-red-50 text-red-900 flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </Card>
      )}

      {/* VIEW 1: In-App QR Showcase matching Image 1 Screen 3 */}
      {viewMode === 'in_app' ? (
        <div className="space-y-4">
          {!qrInfo.isComplete ? (
            /* STATE A: Medical Profile Incomplete - QR Generation Blocked */
            <Card className="p-6 border border-amber-200 shadow-sm text-center space-y-4 bg-white">
              <div className="space-y-1">
                <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900 mt-2">
                  Emergency QR Code Locked
                </h2>
                <p className="text-xs text-slate-500">
                  QR generation is locked until required patient medical details are completed and saved.
                </p>
              </div>

              {/* Incomplete checklist */}
              <div className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-xl text-left space-y-1.5 text-xs text-slate-700">
                <p className="font-bold text-amber-950">Required Emergency Fields Missing:</p>
                <ul className="list-disc list-inside text-amber-900 space-y-0.5 text-xs font-medium">
                  {(qrInfo.missingFields && qrInfo.missingFields.length > 0
                    ? qrInfo.missingFields
                    : ['Blood Group', 'Emergency Contact Name', 'Emergency Contact Phone']
                  ).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 pt-1">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => navigate('/medical-info')}
                  className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-3 text-sm rounded-xl"
                >
                  Complete Medical Information →
                </Button>

                <Button
                  variant="outline"
                  fullWidth
                  disabled={true}
                  className="opacity-50 cursor-not-allowed font-medium text-xs py-2.5"
                >
                  Generate Health QR (Locked)
                </Button>
              </div>
            </Card>
          ) : !qrInfo.qrToken ? (
            /* STATE B: Medical Profile Complete - Ready to Generate QR */
            <Card className="p-6 border border-slate-200 shadow-sm text-center space-y-4 bg-white">
              <div className="space-y-1">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900 mt-2">
                  Medical Information Verified
                </h2>
                <p className="text-xs text-slate-500">
                  Your required emergency details are saved in LifeLink. You can now generate your official Health QR code.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-800">
                  Patient: {patientData.fullName || 'Registered Patient'}
                </p>
                <p className="text-[11px] text-slate-500">
                  A unique, unpredictable cryptographic token will be assigned to your emergency medical record.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <Button
                  variant="primary"
                  fullWidth
                  disabled={actionLoading}
                  onClick={handleGenerateQR}
                  className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-3 text-sm rounded-xl"
                >
                  {actionLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating Secure Token...
                    </span>
                  ) : (
                    'Generate LifeLink Health QR'
                  )}
                </Button>

                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => navigate('/medical-info')}
                  className="font-medium text-xs py-2.5"
                >
                  Edit Medical Information
                </Button>
              </div>
            </Card>
          ) : (
            /* STATE C: QR Code Generated and Active */
            <>
              <Card className="p-6 border border-slate-200 shadow-sm text-center space-y-4 bg-white">
                <div className="space-y-1">
                  <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900 mt-2">
                    Congratulations!
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your LifeLink Health QR has been generated.
                  </p>
                </div>

                {/* QR Code Canvas */}
                <div className="flex justify-center py-2">
                  <QRDisplay
                    value={displayPayload}
                    patientName={patientData.fullName}
                    lifeLinkId={patientData.lifeLinkId}
                    size={240}
                    showDownload={true}
                    showEmblem={false}
                  />
                </div>

                {/* Patient Name & LifeLink ID */}
                <div className="space-y-0.5 pt-1">
                  <h3 className="text-sm font-bold text-slate-900">
                    {patientData.fullName || 'Registered Patient'}
                  </h3>
                  <p className="text-xs font-mono font-bold text-lifelink-600">
                    LifeLink ID: {patientData.lifeLinkId || 'LK987654321'}
                  </p>
                </div>

                {/* Gray info container matching Image 1 Screen 3 */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-600">
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Your QR contains limited emergency info and is safe to share in emergencies.</span>
                </div>

                {/* Blue Action Button matching Image 1 Screen 3 */}
                <div className="pt-2">
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => setViewMode('lock_screen')}
                    className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-2.5"
                  >
                    Go to Lock Screen QR
                  </Button>
                </div>
              </Card>

              {/* Regeneration and Wallpaper download controls */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={downloadingWallpaper ? Loader2 : Image}
                  disabled={downloadingWallpaper}
                  onClick={handleDownloadWallpaper}
                  className="text-xs justify-center"
                >
                  {downloadingWallpaper ? 'Generating...' : 'Save Wallpaper'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={RefreshCw}
                  disabled={actionLoading}
                  onClick={handleRegenerateQR}
                  className="text-xs justify-center"
                >
                  {actionLoading ? 'Rotating...' : 'Rotate Token'}
                </Button>
              </div>
            </>
          )}
        </div>
      ) : (
        /* VIEW 2: Phone Lock Screen Simulation matching Image 1 Screen 4 */
        <div className="space-y-4">
          <div className="relative mx-auto max-w-xs rounded-[40px] border-8 border-slate-900 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white p-6 shadow-2xl overflow-hidden aspect-[9/19]">
            {/* Lock status & clock */}
            <div className="text-center pt-2 space-y-1">
              <div className="flex justify-center">
                <Lock className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-5xl font-light tracking-tight font-sans">
                9:41
              </div>
              <div className="text-xs text-slate-300 font-medium">
                Monday, 10 August
              </div>
            </div>

            {/* Emergency Prompt */}
            <div className="text-center mt-6 space-y-1">
              <h4 className="text-xs font-bold text-white tracking-wide">
                LifeLink Health QR
              </h4>
              <p className="text-[11px] text-slate-400">
                Tap for Emergency Access
              </p>
            </div>

            {/* High-Contrast Centered QR Code matching Image 1 Screen 4 */}
            <div className="mt-4 flex justify-center">
              <div className="p-3 bg-white rounded-2xl shadow-lg">
                <QRDisplay
                  value={displayPayload}
                  size={180}
                  showDownload={false}
                  showEmblem={false}
                />
              </div>
            </div>

            {/* Patient Name & Details */}
            <div className="text-center mt-3">
              <p className="text-xs font-bold text-slate-200">
                {patientData.fullName || 'Registered Patient'}
              </p>
              <p className="text-[10px] text-slate-400">
                Tap &amp; hold for details
              </p>
            </div>

            {/* Lock screen bottom icons: Flashlight and Camera */}
            <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-slate-800/80 backdrop-blur-md flex items-center justify-center text-slate-300">
                <Flashlight className="w-4 h-4" />
              </div>
              <span className="text-[10px] text-slate-400">Swipe up to open</span>
              <div className="w-10 h-10 rounded-full bg-slate-800/80 backdrop-blur-md flex items-center justify-center text-slate-300">
                <Camera className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              icon={downloadingWallpaper ? Loader2 : Download}
              disabled={downloadingWallpaper}
              onClick={handleDownloadWallpaper}
              className="bg-lifelink-600 hover:bg-lifelink-700"
            >
              {downloadingWallpaper
                ? 'Generating Wallpaper...'
                : 'Download Lock-Screen Wallpaper'}
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => setViewMode('in_app')}
            >
              Back to In-App QR
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default QRScreen;
