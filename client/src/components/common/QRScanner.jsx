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
  Upload,
  Image,
  Zap,
} from 'lucide-react';
import Button from './Button';
import Input from './Input';
import Card from './Card';

const SCANNER_REGION_ID = 'lifelink-html5-qr-reader';
const FILE_REGION_ID = 'lifelink-html5-file-reader';

export const QRScanner = ({
  onScanSuccess,
  isResolving = false,
  role = 'paramedic',
  demoToken = '',
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isFileScanning, setIsFileScanning] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const [fileError, setFileError] = useState('');

  const html5QrCodeRef = useRef(null);
  const isMountedRef = useRef(true);
  const fileInputRef = useRef(null);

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
        if (parsed.token) return parsed.token.trim();
      } catch (e) {
        // Fallback to raw string
      }
    }

    // Check if URL format: https://.../emergency/LLQR_... or https://.../emergency/LK...
    if (trimmed.includes('/emergency/')) {
      const parts = trimmed.split('/emergency/');
      if (parts[1]) {
        const cleanPart = parts[1].split(/[?#]/)[0].replace(/\/+$/, '');
        return decodeURIComponent(cleanPart).trim();
      }
    }

    try {
      return decodeURIComponent(trimmed).trim();
    } catch {
      return trimmed;
    }
  };

  /**
   * Explicitly starts camera scanner on user button click
   */
  const startCameraScanner = async () => {
    setCameraError(null);
    setPermissionDenied(false);
    setValidationError('');
    setFileError('');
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

      // Responsive qrbox based on viewfinder to prevent mobile sizing crashes
      const config = {
        fps: 15,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const edge = Math.min(viewfinderWidth, viewfinderHeight);
          const boxSize = Math.max(160, Math.floor(edge * 0.72));
          return { width: boxSize, height: boxSize };
        },
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
      };

      const onScanSuccessCallback = (decodedText) => {
        const token = extractToken(decodedText);
        if (token) {
          stopCameraScanner();
          if (onScanSuccess) {
            onScanSuccess(token);
          }
        }
      };

      const onScanFailureCallback = () => {
        // Frame-by-frame non-match during video scanning (normal)
      };

      try {
        // 1. First attempt: standard rear camera constraint
        await scanner.start(
          { facingMode: 'environment' },
          config,
          onScanSuccessCallback,
          onScanFailureCallback
        );
      } catch (envError) {
        console.warn('Initial facingMode environment failed, checking camera devices list:', envError);
        // 2. Second attempt: Enumerate devices and select back camera
        const devices = await Html5Qrcode.getCameras().catch(() => []);
        if (devices && devices.length > 0) {
          const rearCamera =
            devices.find((d) => /back|rear|environment/i.test(d.label)) ||
            devices[devices.length - 1];
          await scanner.start(
            rearCamera.id,
            config,
            onScanSuccessCallback,
            onScanFailureCallback
          );
        } else {
          // 3. Final fallback: User/front camera
          await scanner.start(
            { facingMode: 'user' },
            config,
            onScanSuccessCallback,
            onScanFailureCallback
          );
        }
      }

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
          'No camera detected on this device. You can upload an image file of the QR or use manual code verification below.'
        );
      } else if (
        errString.includes('NotReadableError') ||
        errString.includes('TrackStartError')
      ) {
        setCameraError(
          'Camera is in use by another application. Please close other camera apps and retry.'
        );
      } else {
        setCameraError(
          `Unable to access camera: ${err?.message || 'Check browser permissions or upload an image file below.'}`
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
   * Handle QR scanning from an image file uploaded by user
   */
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Do not send file to backend - decode locally in browser using html5-qrcode
    setIsFileScanning(true);
    setFileError('');
    setValidationError('');

    try {
      const fileScanner = new Html5Qrcode(FILE_REGION_ID, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });

      const decodedText = await fileScanner.scanFile(file, false);
      await fileScanner.clear();

      const token = extractToken(decodedText);
      if (!token) {
        setFileError('Could not decode a valid LifeLink QR token from this image.');
        return;
      }

      if (onScanSuccess) {
        onScanSuccess(token);
      }
    } catch (err) {
      console.warn('File QR scan failed:', err);
      setFileError('No QR code detected in the selected image. Please ensure the QR code is clearly visible and in focus.');
    } finally {
      setIsFileScanning(false);
      if (e.target) e.target.value = '';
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

  return (
    <div className="space-y-4">
      {/* Hidden DOM element for local image file decoding */}
      <div id={FILE_REGION_ID} className="hidden" />

      {/* Hidden file input for gallery upload */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* 1. Camera Viewfinder Area */}
      <div className="relative w-full aspect-square max-h-[360px] bg-slate-950 rounded-3xl overflow-hidden shadow-xl border-2 border-slate-800 flex flex-col items-center justify-center p-4">
        {/* html5-qrcode DOM Target Element */}
        <div
          id={SCANNER_REGION_ID}
          className={`w-full h-full overflow-hidden rounded-2xl ${
            isScanning ? 'block' : 'opacity-0 absolute pointer-events-none'
          }`}
        />

        {/* Placeholder / Inactive Camera Overlay */}
        {!isScanning && (
          <div className="flex flex-col items-center justify-center text-center p-6 space-y-3 z-10">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-400">
              {isInitializing || isFileScanning ? (
                <Loader2 className="w-8 h-8 animate-spin text-lifelink-400" />
              ) : (
                <Camera className="w-8 h-8 text-slate-300" />
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">
                {isInitializing
                  ? 'Requesting Camera...'
                  : isFileScanning
                  ? 'Scanning Image File...'
                  : 'Scanner Ready'}
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mt-1">
                {isInitializing
                  ? 'Please grant camera access when prompted by your browser.'
                  : isFileScanning
                  ? 'Decoding QR code from image locally...'
                  : 'Scan patient emergency QR via phone camera or upload a saved QR photo.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <Button
                variant="primary"
                size="md"
                disabled={isInitializing || isResolving || isFileScanning}
                icon={isInitializing ? Loader2 : Camera}
                onClick={startCameraScanner}
              >
                {isInitializing ? 'Connecting Camera...' : 'Start Camera Scanner'}
              </Button>

              <Button
                variant="outline"
                size="md"
                disabled={isInitializing || isResolving || isFileScanning}
                icon={isFileScanning ? Loader2 : Upload}
                onClick={() => fileInputRef.current?.click()}
                className="bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800"
              >
                {isFileScanning ? 'Scanning File...' : 'Upload QR Image'}
              </Button>
            </div>
          </div>
        )}
        {/* Active Scanning Overlay Controls */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-20">
            {/* Top Frame Guidance matching Image 2 Screen 3 */}
            <div className="text-center pt-2">
              <span className="text-xs font-semibold text-white/90 drop-shadow-md">
                Align the QR code within the frame
              </span>
            </div>

            {/* Target Reticle with glowing blue corners matching Image 2 Screen 3 */}
            <div className="relative w-56 h-56 self-center flex items-center justify-center">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-lifelink-400 rounded-tl-xl shadow-[0_0_12px_rgba(56,162,255,0.6)]" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-lifelink-400 rounded-tr-xl shadow-[0_0_12px_rgba(56,162,255,0.6)]" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-lifelink-400 rounded-bl-xl shadow-[0_0_12px_rgba(56,162,255,0.6)]" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-lifelink-400 rounded-br-xl shadow-[0_0_12px_rgba(56,162,255,0.6)]" />
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-lifelink-400 to-transparent animate-bounce duration-1000" />
            </div>

            {/* Bottom Controls inside Viewfinder matching Image 2 Screen 3 */}
            <div className="flex items-center justify-between pointer-events-auto pb-1 px-2">
              <button
                type="button"
                onClick={stopCameraScanner}
                className="text-[11px] font-bold bg-slate-900/80 hover:bg-slate-900 text-slate-200 px-3 py-1.5 rounded-full border border-slate-700 backdrop-blur-md"
              >
                Cancel
              </button>

              {/* Torch Button */}
              <button
                type="button"
                className="w-10 h-10 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white flex items-center justify-center border border-slate-700 shadow-md backdrop-blur-md transition-all active:scale-95"
                title="Toggle Torch"
              >
                <Zap className="w-5 h-5 text-amber-300" />
              </button>

              <span className="text-[11px] font-bold text-white bg-slate-900/80 px-2.5 py-1 rounded-full border border-slate-700">
                Live
              </span>
            </div>
          </div>
        )}

        {/* Resolving Token Loading State */}
        {isResolving && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center z-30 p-6 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-lifelink-400 animate-spin" />
            <div>
              <p className="text-sm font-bold text-white">Validating QR Token with Gateway...</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Verifying authorized responder permissions &amp; fetching emergency triage record
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Tips Card matching Image 2 Screen 3 */}
      <Card className="p-4 border border-slate-200 bg-white shadow-sm space-y-1">
        <h4 className="text-xs font-bold text-slate-900">Tips</h4>
        <p className="text-xs text-slate-600 leading-relaxed">
          Ask the patient to show their LifeLink Health QR on lock screen.
        </p>
      </Card>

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
                Your browser blocked camera permissions. To resolve:
                <br />
                • On Android Chrome: Tap the tune/lock icon in the address bar &gt; Permissions &gt; Camera &gt; Allow.
                <br />
                • Or use <strong>Upload QR Image</strong> above, or <strong>Manual Code Entry</strong> below.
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

      {fileError && (
        <Card className="p-3 border border-rose-200 bg-rose-50 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <p className="text-xs text-rose-700">{fileError}</p>
        </Card>
      )}

      {/* 3. Manual Fallback Mode (Zero Authorization Bypass) */}
      <Card className="p-4 border border-slate-200 space-y-3 bg-white">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Manual Code Entry (Secure Fallback)
          </h4>
          <span className="text-[10px] font-mono bg-lifelink-50 text-lifelink-700 px-2 py-0.5 rounded font-bold border border-lifelink-200">
            Server Auth Enforced
          </span>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          If camera scanning is unavailable or responder is working with a physical printout, enter the emergency token or LifeLink ID manually below.
        </p>

        <form onSubmit={handleManualSubmit} className="space-y-2.5">
          <div className="flex gap-2">
            <Input
              placeholder="e.g. LLQR_... or LK98765432"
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
      </Card>
    </div>
  );
};

export default QRScanner;
