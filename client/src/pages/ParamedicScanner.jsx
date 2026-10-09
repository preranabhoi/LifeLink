import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScanLine,
  Flashlight,
  Camera,
  Search,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Info,
} from 'lucide-react';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import { useAuth } from '../context/AuthContext';

export const ParamedicScanner = () => {
  const navigate = useNavigate();
  const { currentRole, logAuditAccess, patientData } = useAuth();

  const [flashlightOn, setFlashlightOn] = useState(false);
  const [manualId, setManualId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSimulateScan = (lifeLinkId = 'LK987654321') => {
    setIsScanning(true);
    setErrorMsg('');

    setTimeout(() => {
      setIsScanning(false);
      // Log access audit entry
      logAuditAccess(
        currentRole === 'doctor' ? 'Dr. Amit Deshmukh' : 'Paramedic - Rohit Patil',
        currentRole === 'doctor' ? 'MD (Emergency Medicine)' : 'LifeLink Paramedic',
        'ACCESS GRANTED'
      );

      navigate(`/access-result?id=${lifeLinkId}&role=${currentRole}`);
    }, 900);
  };

  const handleManualSearch = (e) => {
    e.preventDefault();
    if (!manualId.trim()) {
      setErrorMsg('Please enter a valid LifeLink ID');
      return;
    }
    handleSimulateScan(manualId.trim());
  };

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-2 sm:px-0">
      <PageHeader
        title="Scan Patient QR"
        subtitle="Align the QR code within the frame"
        backTo={currentRole === 'doctor' ? '/doctor-dashboard' : '/welcome'}
      />

      {/* 1. Scanner Camera Viewfinder matching Screenshot 2 Panel 3 */}
      <div className="relative w-full aspect-[4/5] sm:aspect-square bg-slate-950 rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-between p-6 border-2 border-slate-800 select-none">
        {/* Top Viewfinder Banner */}
        <div className="z-20 text-center space-y-1">
          <span className="text-[11px] font-bold text-slate-300 bg-slate-900/80 px-3 py-1 rounded-full border border-slate-700/60 backdrop-blur-md">
            {isScanning ? 'Decoding Emergency QR...' : 'Point camera at Patient Lock-Screen QR'}
          </span>
        </div>

        {/* Central Scan Frame with Blue Corner Brackets */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* 4 Corner Targeting Brackets */}
          <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-lifelink-400 rounded-tl-xl" />
          <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-lifelink-400 rounded-tr-xl" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-lifelink-400 rounded-bl-xl" />
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-lifelink-400 rounded-br-xl" />

          {/* Animated Scanning Beam */}
          <div className="w-full h-1 bg-gradient-to-r from-transparent via-lifelink-400 to-transparent shadow-[0_0_15px_#38a2ff] animate-bounce duration-1000" />

          {/* Center Target Indicator */}
          <div className="text-center text-slate-400/80 text-xs font-mono">
            {isScanning ? (
              <div className="flex items-center gap-2 text-lifelink-300 font-bold">
                <ScanLine className="w-6 h-6 animate-pulse" />
                <span>Scanning...</span>
              </div>
            ) : (
              <span>[ Emergency Target Area ]</span>
            )}
          </div>
        </div>

        {/* Viewfinder Controls (Flashlight) */}
        <div className="z-20 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setFlashlightOn(!flashlightOn)}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              flashlightOn
                ? 'bg-amber-400 text-slate-950 shadow-[0_0_20px_#f59e0b]'
                : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-700'
            }`}
            title="Toggle Flashlight"
          >
            <Flashlight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 2. Quick Simulation Scan Button for Desktop & Demo Testing */}
      <Card className="p-4 border-2 border-lifelink-200 bg-lifelink-50/50 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-lifelink-800">
            <Sparkles className="w-4 h-4 text-lifelink-600" />
            <span>1-Click Test Simulation</span>
          </div>
          <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-lifelink-200 font-mono text-lifelink-700 font-bold">
            Demo Mode
          </span>
        </div>

        <Button
          variant="primary"
          size="md"
          fullWidth
          disabled={isScanning}
          icon={ScanLine}
          onClick={() => handleSimulateScan(patientData.lifeLinkId)}
        >
          {isScanning
            ? 'Scanning QR...'
            : `Simulate Scanning ${patientData.fullName}'s QR (${patientData.lifeLinkId})`}
        </Button>
      </Card>

      {/* 3. Manual LifeLink ID Fallback Search */}
      <Card className="p-4 border border-slate-200">
        <form onSubmit={handleManualSearch} className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Or Enter LifeLink ID Manually
          </p>
          <div className="flex gap-2">
            <Input
              placeholder="e.g. LK987654321"
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
              className="flex-1"
              icon={Search}
              error={errorMsg}
            />
            <Button type="submit" variant="secondary" size="md" icon={ArrowRight}>
              Search
            </Button>
          </div>
        </form>
      </Card>

      {/* 4. Tips Card matching Screenshot 2 Panel 3 */}
      <Card className="p-4 border border-slate-200 bg-slate-50 flex items-start gap-3">
        <Info className="w-5 h-5 text-lifelink-600 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-xs font-bold text-slate-800">Tips for Responders</h4>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            Ask the conscious patient or bystanders to show their LifeLink Health QR directly from the phone lock-screen.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default ParamedicScanner;
