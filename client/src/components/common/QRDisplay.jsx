import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { HeartPulse, Download, Check, Shield } from 'lucide-react';
import Button from './Button';

export const QRDisplay = ({
  value = 'https://lifelink.app/emergency/demo',
  patientName = '',
  lifeLinkId = '',
  size = 240,
  showDownload = true,
  showEmblem = false,
  className = '',
}) => {
  const canvasRef = useRef(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (canvasRef.current && value) {
      QRCode.toCanvas(
        canvasRef.current,
        value,
        {
          width: size,
          margin: 2,
          color: {
            dark: '#000000', // Pure pitch-black for maximum optical phone camera contrast
            light: '#FFFFFF',
          },
          errorCorrectionLevel: 'M', // High-fidelity scan reliability without dense clutter
        },
        (error) => {
          if (error) console.error('Error generating QR code:', error);
        }
      );
    }
  }, [value, size]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `LifeLink-Health-QR-${lifeLinkId || 'patient'}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* QR Code Container */}
      <div className="relative p-3.5 bg-white rounded-3xl border-2 border-slate-200 shadow-md flex items-center justify-center">
        <canvas ref={canvasRef} className="rounded-2xl block" />

        {/* Small subtle badge only if explicitly requested, sized safely */}
        {showEmblem && (
          <div className="absolute inset-0 m-auto w-7 h-7 rounded-lg bg-white p-0.5 shadow-sm border border-slate-200 flex items-center justify-center pointer-events-none">
            <div className="w-full h-full rounded bg-lifelink-600 flex items-center justify-center text-white">
              <HeartPulse className="w-3.5 h-3.5" />
            </div>
          </div>
        )}
      </div>

      {/* Patient Name & LifeLink ID Badge */}
      <div className="mt-3 text-center">
        <h4 className="text-base font-bold text-slate-900 tracking-tight">
          {patientName || 'LifeLink Health QR'}
        </h4>
        {lifeLinkId ? (
          <p className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center justify-center gap-1.5 font-mono">
            <Shield className="w-3.5 h-3.5 text-lifelink-600" />
            LifeLink ID: <span className="text-lifelink-700 font-bold">{lifeLinkId}</span>
          </p>
        ) : null}
      </div>

      {/* Download Action */}
      {showDownload && (
        <div className="mt-4 w-full max-w-xs">
          <Button
            variant="outline"
            size="sm"
            fullWidth
            icon={downloaded ? Check : Download}
            onClick={handleDownload}
            className={downloaded ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : ''}
          >
            {downloaded ? 'Saved to Downloads!' : 'Download QR Image'}
          </Button>
        </div>
      )}
    </div>
  );
};

export default QRDisplay;
