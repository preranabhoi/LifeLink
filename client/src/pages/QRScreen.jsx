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
  Bell,
  BellOff,
  Eye,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import PageHeader from '../components/common/PageHeader';
import QRDisplay from '../components/common/QRDisplay';
import { useAuth } from '../context/AuthContext';
import { qrService } from '../services/qrService';
import { emergencyLockService } from '../services/emergencyLockService';

export const QRScreen = () => {
  const navigate = useNavigate();
  const { patientData } = useAuth();

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [lockActionLoading, setLockActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isNativePlatform, setIsNativePlatform] = useState(false);
  const [lockNotificationEnabled, setLockNotificationEnabled] = useState(false);

  const [qrInfo, setQrInfo] = useState({
    qrToken: '',
    qrStatus: 'active',
    qrPayload: '',
    qrLastGeneratedAt: null,
    lifeLinkId: patientData.lifeLinkId || 'LK987654321',
  });

  // Modal / Confirm state for token rotation / revocation
  const [showRevokeModal, setShowRevokeModal] = useState(false);

  // Helper to render high-res base64 QR for native Android disk cache
  const generateQRBase64 = async (payload) => {
    try {
      return await QRCode.toDataURL(payload, {
        width: 400,
        margin: 2,
        color: {
          dark: '#0A2540',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'H',
      });
    } catch (e) {
      console.warn('Could not generate base64 QR for native cache:', e);
      return '';
    }
  };

  // Fetch live QR token on mount
  const loadPatientQR = async () => {
    setLoading(true);
    setErrorMsg('');
    const native = emergencyLockService.isNative();
    setIsNativePlatform(native);

    const savedPref = localStorage.getItem('lifelink_lock_notification_pref') === 'true';
    setLockNotificationEnabled(savedPref);

    try {
      const res = await qrService.getMyQR();
      if (res?.success && res.data) {
        setQrInfo(res.data);

        // Sync with native Android layer if running as installed app
        if (native && res.data.qrStatus === 'active') {
          const payload = res.data.qrPayload || JSON.stringify({ app: 'LifeLink', token: res.data.qrToken, v: 1 });
          const base64 = await generateQRBase64(payload);
          await emergencyLockService.setEmergencyQR({
            qrPayload: payload,
            qrToken: res.data.qrToken,
            enableNotification: savedPref,
            qrImageBase64: base64,
          });
        }
      } else {
        // Fallback for offline demo
        const fallbackToken = `LLQR_DEMO_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
        const fallbackPayload = JSON.stringify({ app: 'LifeLink', token: fallbackToken, v: 1 });
        const fallbackData = {
          qrToken: fallbackToken,
          qrStatus: 'active',
          qrPayload: fallbackPayload,
          qrLastGeneratedAt: new Date().toISOString(),
          lifeLinkId: patientData.lifeLinkId || 'LK987654321',
        };
        setQrInfo(fallbackData);

        if (native) {
          const base64 = await generateQRBase64(fallbackPayload);
          await emergencyLockService.setEmergencyQR({
            qrPayload: fallbackPayload,
            qrToken: fallbackToken,
            enableNotification: savedPref,
            qrImageBase64: base64,
          });
        }
      }
    } catch (err) {
      console.warn('Failed to load live QR token, using fallback:', err.message);
      const fallbackToken = `LLQR_DEMO_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
      const fallbackPayload = JSON.stringify({ app: 'LifeLink', token: fallbackToken, v: 1 });
      const fallbackData = {
        qrToken: fallbackToken,
        qrStatus: 'active',
        qrPayload: fallbackPayload,
        qrLastGeneratedAt: new Date().toISOString(),
        lifeLinkId: patientData.lifeLinkId || 'LK987654321',
      };
      setQrInfo(fallbackData);

      if (native) {
        const base64 = await generateQRBase64(fallbackPayload);
        await emergencyLockService.setEmergencyQR({
          qrPayload: fallbackPayload,
          qrToken: fallbackToken,
          enableNotification: savedPref,
          qrImageBase64: base64,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatientQR();
  }, []);

  const displayPayload =
    qrInfo.qrPayload ||
    JSON.stringify({ app: 'LifeLink', token: qrInfo.qrToken, v: 1 });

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

        // Update native Android emergency cache
        if (emergencyLockService.isNative()) {
          const payload = res.data.qrPayload || JSON.stringify({ app: 'LifeLink', token: res.data.qrToken, v: 1 });
          const base64 = await generateQRBase64(payload);
          await emergencyLockService.setEmergencyQR({
            qrPayload: payload,
            qrToken: res.data.qrToken,
            enableNotification: lockNotificationEnabled,
            qrImageBase64: base64,
          });
        }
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

        // Clear native emergency cache and dismiss lock-screen notification
        if (emergencyLockService.isNative()) {
          await emergencyLockService.clearEmergencyQR();
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to revoke QR token.');
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle lock-screen notification option
  const handleToggleLockNotification = async () => {
    if (isRevoked) return;
    const nextState = !lockNotificationEnabled;
    setLockActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (!isNativePlatform) {
        // Browser mode: update preference and show honest notice
        setLockNotificationEnabled(nextState);
        localStorage.setItem('lifelink_lock_notification_pref', String(nextState));
        setSuccessMsg(
          nextState
            ? 'Lock-screen preference enabled! On an Android phone with the LifeLink app, this pins a tap-to-display emergency notification to the lock screen.'
            : 'Lock-screen notification preference turned off.'
        );
        return;
      }

      // Android Native mode
      if (nextState) {
        // Request POST_NOTIFICATIONS permission (Android 13+)
        const permRes = await emergencyLockService.requestNotificationPermission();
        const checkPerm = await emergencyLockService.checkNotificationPermission();
        if (!checkPerm.granted && !permRes.granted) {
          setErrorMsg('Notification permission was denied. Please allow notifications in Android Settings > Apps > LifeLink to enable the lock-screen shortcut.');
          return;
        }
      }

      const base64 = await generateQRBase64(displayPayload);
      await emergencyLockService.setEmergencyQR({
        qrPayload: displayPayload,
        qrToken: qrInfo.qrToken,
        enableNotification: nextState,
        qrImageBase64: base64,
      });

      setLockNotificationEnabled(nextState);
      localStorage.setItem('lifelink_lock_notification_pref', String(nextState));
      setSuccessMsg(
        nextState
          ? 'Emergency lock-screen notification activated! A persistent "LifeLink Emergency QR — Tap to display" notification is now ready on your lock screen.'
          : 'Emergency lock-screen notification disabled.'
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update lock-screen notification setting.');
    } finally {
      setLockActionLoading(false);
    }
  };

  // Manually launch native EmergencyQRActivity for preview/testing
  const handlePreviewLockScreen = async () => {
    if (!isNativePlatform) {
      setErrorMsg('The native lock-screen Activity can only be previewed on an Android phone or emulator running the LifeLink app.');
      return;
    }
    if (isRevoked) {
      setErrorMsg('Cannot preview lock-screen QR because the current code is revoked. Please reactivate your QR first.');
      return;
    }

    try {
      const base64 = await generateQRBase64(displayPayload);
      await emergencyLockService.setEmergencyQR({
        qrPayload: displayPayload,
        qrToken: qrInfo.qrToken,
        enableNotification: lockNotificationEnabled,
        qrImageBase64: base64,
      });
      await emergencyLockService.launchEmergencyScreen();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to launch native Emergency QR Activity.');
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

      {/* 2. Priority 1-4: Android Emergency Lock-Screen Display Card */}
      <Card className="p-5 border border-slate-200 shadow-sm bg-white space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-lifelink-50 border border-lifelink-100 flex items-center justify-center text-lifelink-600">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Lock-Screen Emergency QR
              </h3>
              <p className="text-xs text-slate-500">
                Rapid access for first responders without unlocking phone
              </p>
            </div>
          </div>
          <Badge variant={isNativePlatform ? 'green' : 'slate'} size="sm">
            {isNativePlatform ? 'Android Native' : 'Browser Mode'}
          </Badge>
        </div>

        {/* Feature Controls */}
        <div className="space-y-3 pt-1">
          {/* Toggle: Lock-Screen Notification */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {lockNotificationEnabled ? (
                <Bell className="w-4 h-4 text-lifelink-600 shrink-0 mt-0.5" />
              ) : (
                <BellOff className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <label
                  htmlFor="lock-notification-toggle"
                  className="text-xs font-semibold text-slate-800 cursor-pointer block"
                >
                  Enable Lock-Screen Notification
                </label>
                <p className="text-[11px] text-slate-500 leading-tight">
                  Pins a privacy-conscious <span className="font-medium text-slate-700">"LifeLink Emergency QR — Tap to display"</span> alert to your phone's lock screen.
                </p>
              </div>
            </div>

            <button
              id="lock-notification-toggle"
              type="button"
              role="switch"
              aria-checked={lockNotificationEnabled}
              disabled={lockActionLoading || actionLoading || isRevoked}
              onClick={handleToggleLockNotification}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-lifelink-500 focus:ring-offset-2 ${
                lockNotificationEnabled ? 'bg-lifelink-600' : 'bg-slate-300'
              } ${isRevoked ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  lockNotificationEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Preview Native Activity Button (Android Only) */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              icon={Eye}
              disabled={actionLoading || lockActionLoading || isRevoked || !isNativePlatform}
              onClick={handlePreviewLockScreen}
              className="text-xs"
            >
              {isNativePlatform ? 'Preview Lock-Screen View' : 'Preview Available on Android APK'}
            </Button>
          </div>
        </div>

        {/* Plain Language Security & Device Limitations Notice */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3 space-y-1.5 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-xs">
            <Info className="w-3.5 h-3.5 text-lifelink-600" />
            <span>Device Settings & Privacy Policy</span>
          </div>
          <ul className="list-disc pl-4 space-y-1 text-slate-600 leading-relaxed">
            <li>
              <strong>Over-Keyguard Architecture:</strong> Uses official Android APIs (<code className="text-slate-700 bg-slate-200/60 px-1 py-0.5 rounded">setShowWhenLocked</code> &amp; <code className="text-slate-700 bg-slate-200/60 px-1 py-0.5 rounded">setTurnScreenOn</code>) to display the emergency screen without asking for your PIN, password, or biometrics.
            </li>
            <li>
              <strong>Zero Security Bypass:</strong> Exiting the screen immediately returns the phone to its normal locked state. Your device remains fully locked.
            </li>
            <li>
              <strong>Zero Lock-Screen PII:</strong> The emergency screen displays strictly the high-contrast QR and LifeLink branding. No patient names, Aadhaar numbers, or medical records are shown on the lock screen.
            </li>
            <li>
              <strong>Lock-Screen Notification Settings:</strong> On certain Android devices (e.g. Samsung, Xiaomi, OnePlus), ensure your device settings allow notifications on the lock screen (<span className="italic">Settings &gt; Notifications &gt; Lock screen notifications &gt; Show content</span>).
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
              If revoked, first responders will not be able to pull up your emergency health profile until you generate a new QR. Any active lock-screen shortcuts will also be disabled. Are you sure you want to proceed?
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
