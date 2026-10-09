import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  Smartphone,
  Share2,
  Flashlight,
  Camera,
  ArrowLeft,
  Shield,
  HeartPulse,
  Download,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import QRDisplay from '../components/common/QRDisplay';
import { useAuth } from '../context/AuthContext';

export const QRScreen = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { patientData } = useAuth();

  // Mode: regular QR card view or simulated lock-screen mode
  const [isLockScreenMode, setIsLockScreenMode] = useState(
    searchParams.get('lockscreen') === 'true'
  );

  useEffect(() => {
    setIsLockScreenMode(searchParams.get('lockscreen') === 'true');
  }, [searchParams]);

  const toggleLockScreenMode = (val) => {
    setIsLockScreenMode(val);
    setSearchParams(val ? { lockscreen: 'true' } : {});
  };

  // QR value encoded payload (simulated emergency link)
  const qrPayload = `https://lifelink.app/emergency/${patientData.lifeLinkId}`;

  // If in Lock-Screen Mode, render the full lock screen mockup matching Screenshot 1 (Panel 4)
  if (isLockScreenMode) {
    return (
      <div className="relative min-h-[90vh] max-w-sm mx-auto rounded-[42px] bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white p-6 flex flex-col justify-between overflow-hidden shadow-2xl border-4 border-slate-800 select-none">
        {/* Top bar with back to normal mode */}
        <div className="flex items-center justify-between text-xs text-slate-400">
          <button
            onClick={() => toggleLockScreenMode(false)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit Lock Screen
          </button>
          <span className="font-mono text-slate-500">Demo Lock Screen</span>
        </div>

        {/* Lock Screen Time & Date */}
        <div className="text-center space-y-1 my-4">
          <p className="text-5xl font-light tracking-tight text-slate-100">
            9:41
          </p>
          <p className="text-sm font-medium text-slate-300">
            Monday, 10 August
          </p>
        </div>

        {/* Lock Screen Emergency QR Card matching Screenshot 1 Panel 4 */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-3xl p-5 border border-slate-700/60 text-center space-y-3 shadow-2xl">
          <div>
            <h3 className="text-sm font-bold tracking-tight text-white">
              LifeLink Health QR
            </h3>
            <p className="text-[11px] text-lifelink-300 font-medium">
              Tap for Emergency Access
            </p>
          </div>

          {/* High Contrast QR Code */}
          <div className="flex justify-center">
            <QRDisplay
              value={qrPayload}
              patientName={patientData.fullName}
              lifeLinkId={patientData.lifeLinkId}
              size={190}
              showDownload={false}
              showEmblem={true}
            />
          </div>

          <p className="text-[10px] text-slate-400 font-medium">
            Tap & hold for emergency details
          </p>
        </div>

        {/* Bottom Lock Screen Controls */}
        <div className="pt-6 space-y-4">
          <div className="flex items-center justify-between px-4">
            <button
              className="w-11 h-11 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-300 active:bg-slate-700"
              title="Flashlight"
            >
              <Flashlight className="w-5 h-5" />
            </button>
            <button
              className="w-11 h-11 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-300 active:bg-slate-700"
              title="Camera"
            >
              <Camera className="w-5 h-5" />
            </button>
          </div>

          <div className="text-center">
            <p className="text-[11px] text-slate-400">Swipe up to open</p>
            <div className="w-32 h-1 bg-slate-500 rounded-full mx-auto mt-2" />
          </div>
        </div>
      </div>
    );
  }

  // Standard QR Screen matching Screenshot 1 (Panel 3)
  return (
    <div className="max-w-xl mx-auto space-y-5 pb-20 px-2 sm:px-0">
      <PageHeader
        title="Your Health QR is Ready"
        subtitle="Manage and export your life-saving QR identity"
        backTo="/patient-dashboard"
      />

      {/* 1. Congratulations Banner matching Screenshot 1 */}
      <div className="text-center space-y-2 pt-1">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">
          Congratulations!
        </h2>
        <p className="text-xs text-slate-600 font-medium max-w-sm mx-auto">
          Your LifeLink Health QR has been generated and is ready for emergency access.
        </p>
      </div>

      {/* 2. QR Code Showcase Card */}
      <Card className="p-6 border border-slate-200 shadow-sm flex flex-col items-center">
        <QRDisplay
          value={qrPayload}
          patientName={patientData.fullName}
          lifeLinkId={patientData.lifeLinkId}
          size={210}
          showDownload={true}
          showEmblem={true}
        />
      </Card>

      {/* 3. Safety Notice Banner matching Screenshot 1 */}
      <div className="p-3.5 rounded-2xl bg-slate-100/90 border border-slate-200 flex items-start gap-3 text-slate-700">
        <Lock className="w-4 h-4 text-lifelink-600 shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed">
          Your QR contains <strong>limited emergency info</strong> (blood group, critical allergies, emergency contact) and is safe to share on your phone's lock screen.
        </p>
      </div>

      {/* 4. Action Buttons */}
      <div className="space-y-2.5 pt-1">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          icon={Smartphone}
          onClick={() => toggleLockScreenMode(true)}
        >
          Go to Lock Screen QR Preview
        </Button>

        <Button
          variant="outline"
          size="md"
          fullWidth
          icon={ArrowLeft}
          onClick={() => navigate('/patient-dashboard')}
        >
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default QRScreen;
