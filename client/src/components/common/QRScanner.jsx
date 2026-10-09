import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Search,
  ArrowRight,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import Button from './Button';
import Input from './Input';
import Card from './Card';

const SCANNER_REGION_ID = 'lifelink-html5-qr-reader';

export const QRScanner = ({
  onScanSuccess,
  isResolving = false,
  role = 'paramedic',
  demoToken = 'LLQR_DEMO_PATIENT_TOKEN_SECURE_HASH_VAL',
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [validationError, setValidationError] = useState('');

  const html5QrCodeRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCameraScanner();
    };
  }, []);

  /**
   * Parse scanned raw text to extract the opaque LifeLink QR token
   */
  const extractToken = (rawText) => {
    if (!rawText) return '';
    const trimmed = rawText.trim();

    // Check if JSON payload: { app: 'LifeLink', token: 'LLQR_...', v: 1 }
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.token) return parsed.token;
      } catch (e) {
        // Fallback to raw string
      }
    }

    // Check if URL format: https://.../emergency/LLQR_... or https://.../emergency/LK...
    if (trimmed.includes('/emergency/')) {
      const parts = trimmed.split('/emergency/');
      if (parts[1]) return parts[1].split('?')[0];
    }

    return trimmed;
  };

  /**
   * Explicitly starts camera scanner on user button click
   */
  const startCameraScanner = async () => {
    setCameraError(null);
    setPermissionDenied(false);
    setValidationError('');
    setIsInitializing(true);

    try {
      // Ensure any previous scanner instance is stopped
      if (html5QrCodeRef.current) {
        try {
          await html5QrCodeRef.current.stop();
        } catch (e) {
          // ignore
        }
      }

      const scanner = new Html5Qrcode(SCANNER_REGION_ID, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      html5QrCodeRef.current = scanner;

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
      };

      await scanner.start(
        { facingMode: 'environment' }, // Prefer back/environment camera on phones
        config,
        (decodedText) => {
          // Successful QR scan
          const token = extractToken(decodedText);
          stopCameraScanner();
          if (onScanSuccess) {
            onScanSuccess(token);
          }
        },
        (errorMessage) => {
          // Frame-by-frame non-match (normal during video scanning)
        }
      );

      if (isMountedRef.current) {
        setIsScanning(true);
        setIsInitializing(false);
      }
    } catch (err) {
      console.warn('Camera scanner initialization error:', err);
      if (!isMountedRef.current) return;

      setIsInitializing(false);
      setIsScanning(false);

      const errString = String(err?.name || err?.message || err);

      if (
        errString.includes('NotAllowedError') ||
        errString.includes('PermissionDeniedError') ||
        errString.includes('Permission denied')
      ) {
        setPermissionDenied(true);
        setCameraError(
          'Camera permission was denied. Please allow camera access in your browser settings to scan physical QR codes.'
        );
      } else if (
        errString.includes('NotFoundError') ||
        errString.includes('DevicesNotFoundError')
      ) {
        setCameraError(
          'No camera detected on this device. Use the manual test mode below for phone or desktop demonstration.'
        );
      } else if (
        errString.includes('NotReadableError') ||
        errString.includes('TrackStartError')
      ) {
        setCameraError(
          'Camera is in use by another app. Please close other camera apps and retry.'
        );
      } else {
        setCameraError(
          `Unable to access camera: ${err?.message || 'Check browser permissions or use manual test mode.'}`
        );
      }
    }
  };

  /**
   * Cleanly stop camera feed and releases hardware tracks
   */
  const stopCameraScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }
        await html5QrCodeRef.current.clear();
      } catch (err) {
        // Safe ignore
      }
      html5QrCodeRef.current = null;
    }
    if (isMountedRef.current) {
      setIsScanning(false);
      setIsInitializing(false);
    }
  };

  /**
   * Handle Manual Token Input Form Submission
   */
  const handleManualSubmit = (e) => {
    e.preventDefault();
    const token = extractToken(manualInput);
    if (!token) {
      setValidationError('Please enter a valid QR token or LifeLink identifier.');
      return;
    }
    setValidationError('');
    if (onScanSuccess) {
      onScanSuccess(token);
    }
  };

  /**
   * Handle 1-Click Fast Simulation Scan
   */
  const handleDemoQuickScan = (tokenToUse) => {
    setValidationError('');
    if (onScanSuccess) {
      onScanSuccess(tokenToUse || demoToken);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Camera Viewfinder Area */}
      <div className="relative w-full aspect-square max-h-[360px] bg-slate-950 rounded-3xl overflow-hidden shadow-xl border-2 border-slate-800 flex flex-col items-center justify-center p-4">
        {/* html5-qrcode DOM Target Element */}
        <div
          id={SCANNER_REGION_ID}
          className={`w-full h-full ${isScanning ? 'block' : 'hidden'}`}
        />

        {/* Placeholder / Inactive Camera Overlay */}
        {!isScanning && (
          <div className="flex flex-col items-center justify-center text-center p-6 space-y-3 z-10">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-400">
              {isInitializing ? (
                <Loader2 className="w-8 h-8 animate-spin text-lifelink-400" />
              ) : (
                <Camera className="w-8 h-8 text-slate-300" />
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">
                {isInitializing ? 'Requesting Camera...' : 'Camera Inactive'}
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mt-1">
                {isInitializing
                  ? 'Please grant camera permission if prompted by browser.'
                  : 'Tap below to activate your phone camera and scan emergency health QR.'}
              </p>
            </div>

            <div className="pt-2">
              <Button
                variant="primary"
                size="md"
                disabled={isInitializing || isResolving}
                icon={isInitializing ? Loader2 : Camera}
                onClick={startCameraScanner}
              >
                {isInitializing ? 'Connecting Camera...' : 'Start Camera Scanner'}
              </Button>
            </div>
          </div>
        )}

        {/* Active Scanning Overlay Controls */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-20">
            <div className="flex justify-between items-center pointer-events-auto">
              <span className="text-[11px] font-bold text-white bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-full border border-slate-700 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Live Camera Scanner
              </span>

              <button
                type="button"
                onClick={stopCameraScanner}
                className="text-xs font-bold bg-rose-600/90 hover:bg-rose-600 text-white px-3 py-1 rounded-full shadow-md backdrop-blur-md transition-colors pointer-events-auto"
              >
                Stop Scanner
              </button>
            </div>

            {/* Target Reticle */}
            <div className="relative w-52 h-52 self-center flex items-center justify-center">
              <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-lifelink-400 rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-lifelink-400 rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-lifelink-400 rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-lifelink-400 rounded-br-lg" />
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-lifelink-400 to-transparent animate-bounce duration-1000" />
            </div>

            <p className="text-[11px] text-center text-slate-300 bg-slate-950/70 py-1 rounded-lg">
              Align LifeLink QR code within target brackets
            </p>
          </div>
        )}

        {/* Resolving Token Loading State */}
        {isResolving && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center z-30 p-6 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-lifelink-400 animate-spin" />
            <div>
              <p className="text-sm font-bold text-white">Validating QR Token...</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Verifying scanner authorization & retrieving emergency profile
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 2. Permission & Hardware Alerts */}
      {permissionDenied && (
        <Card className="p-4 border-2 border-rose-200 bg-rose-50/70 space-y-2">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-rose-900">
                Camera Access Blocked
              </h4>
              <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">
                Your browser blocked camera permissions. To fix:
                <br />
                • On Android Chrome: Tap the lock icon in the address bar &gt; Permissions &gt; Camera &gt; Allow.
                <br />
                • Or use the <strong>Manual Test Mode</strong> below for instant phone demo testing.
              </p>
            </div>
          </div>
        </Card>
      )}

      {cameraError && !permissionDenied && (
        <Card className="p-4 border border-amber-200 bg-amber-50/70 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-amber-900">Camera Notice</h4>
            <p className="text-xs text-amber-700 mt-0.5">{cameraError}</p>
          </div>
        </Card>
      )}

      {/* 3. Manual Fallback & Demo Mode (Requirement 8) */}
      <Card className="p-4 border border-slate-200 space-y-3 bg-white">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Manual Test Mode (Phone & Desktop Demo)
          </h4>
          <span className="text-[10px] font-mono bg-lifelink-50 text-lifelink-700 px-2 py-0.5 rounded font-bold border border-lifelink-200">
            Zero-Bypass Auth
          </span>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          If camera is unavailable on your test device, enter the QR token manually.
          The token will be verified through the secure server-side authorization gate.
        </p>

        <form onSubmit={handleManualSubmit} className="space-y-2.5">
          <div className="flex gap-2">
            <Input
              placeholder="e.g. LLQR_9a8f... or LK987654321"
              value={manualInput}
              onChange={(e) => {
                setManualInput(e.target.value);
                setValidationError('');
              }}
              className="flex-1"
              icon={Search}
              error={validationError}
            />
            <Button
              type="submit"
              variant="secondary"
              size="md"
              disabled={isResolving}
              icon={isResolving ? Loader2 : ArrowRight}
            >
              Verify
            </Button>
          </div>
        </form>

        {/* Fast 1-Click Simulation Button */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            fullWidth
            disabled={isResolving}
            icon={Sparkles}
            onClick={() => handleDemoQuickScan(demoToken)}
            className="text-xs"
          >
            {isResolving ? 'Verifying with Backend...' : '1-Click Scan Demo Patient QR'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default QRScanner;
