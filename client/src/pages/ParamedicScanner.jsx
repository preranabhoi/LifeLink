import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScanLine,
  AlertCircle,
  CheckCircle2,
  Info,
  ShieldAlert,
  ArrowLeft,
  Stethoscope,
  Ambulance,
  Lock,
  UserCheck,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import QRScanner from '../components/common/QRScanner';
import { useAuth } from '../context/AuthContext';
import { qrService } from '../services/qrService';

export const ParamedicScanner = () => {
  const navigate = useNavigate();
  const { currentRole, currentUser, logAuditAccess, patientData } = useAuth();

  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState('');
  const [errorType, setErrorType] = useState(''); // 'forbidden' | 'not_found' | 'unauthorized' | 'generic'
  const [demoToken, setDemoToken] = useState('LLQR_DEMO_PATIENT_TOKEN_SECURE_HASH_VAL');

  // Load patient's active QR token for quick demo testing if available
  useEffect(() => {
    const fetchDemoToken = async () => {
      try {
        const res = await qrService.getMyQR();
        if (res?.success && res.data?.qrToken) {
          setDemoToken(res.data.qrToken);
        }
      } catch (e) {
        // Safe ignore
      }
    };
    fetchDemoToken();
  }, []);

  /**
   * Handle Scanned or Manually Submitted QR Token
   */
  const handleResolveQR = async (scannedToken) => {
    setIsResolving(true);
    setResolveError('');
    setErrorType('');

    try {
      const res = await qrService.resolveQR(scannedToken);

      if (res?.success && res.data) {
        // Log access in client audit trail context for demonstration
        const accessorName = currentUser?.fullName || (currentRole === 'doctor' ? 'Dr. Amit Deshmukh' : 'Paramedic Rohit Patil');
        const accessorRole = currentRole === 'doctor' ? 'Doctor (MD Emergency Medicine)' : 'LifeLink Paramedic';
        logAuditAccess(accessorName, accessorRole, 'ACCESS GRANTED');

        // Navigate to Access Result screen with live resolved payload
        navigate('/access-result', {
          state: {
            resolvedData: res.data,
            scannedToken,
          },
        });
      }
    } catch (err) {
      console.warn('QR resolution failed:', err);
      const status = err?.status || err?.response?.status;
      const message = err?.message || 'Failed to verify emergency QR token.';

      if (status === 403) {
        setErrorType('forbidden');
        setResolveError(
          message || 'Access Forbidden: Your account is pending verification or lacks authorization to access this patient record.'
        );
      } else if (status === 404) {
        setErrorType('not_found');
        setResolveError(
          'QR Code Invalid or Revoked: The scanned emergency identifier does not match any active patient record.'
        );
      } else if (status === 401) {
        setErrorType('unauthorized');
        setResolveError(
          'Session Expired: You must be logged in as an authorized paramedic or doctor to resolve emergency QR codes.'
        );
      } else {
        setErrorType('generic');
        setResolveError(message);
      }
    } finally {
      setIsResolving(false);
    }
  };

  const isDoctor = currentRole === 'doctor';

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-2 sm:px-0">
      <PageHeader
        title={isDoctor ? 'Physician Emergency Scanner' : 'Paramedic Emergency Scanner'}
        subtitle={
          isDoctor
            ? 'Scan patient QR for verified clinical access'
            : 'Scan patient QR for first-responder emergency triage'
        }
        backTo={isDoctor ? '/doctor-dashboard' : '/welcome'}
      />

      {/* Role & Verification Badge Header */}
      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-100/90 border border-slate-200 text-xs">
        <div className="flex items-center gap-2">
          {isDoctor ? (
            <Stethoscope className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <Ambulance className="w-4 h-4 text-amber-600 shrink-0" />
          )}
          <span className="font-bold text-slate-800">
            Active Role: <span className="capitalize">{currentRole}</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-semibold text-slate-600">
          <Lock className="w-3.5 h-3.5 text-lifelink-600" />
          <span>Server-Gated RBAC</span>
        </div>
      </div>

      {/* Error Alert Display */}
      {resolveError && (
        <Card
          className={`p-4 border-2 ${
            errorType === 'forbidden'
              ? 'border-rose-300 bg-rose-50/90 text-rose-950'
              : 'border-amber-300 bg-amber-50/90 text-amber-950'
          }`}
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                errorType === 'forbidden' ? 'text-rose-600' : 'text-amber-600'
              }`}
            />
            <div className="text-xs space-y-1">
              <p className="font-extrabold text-sm">
                {errorType === 'forbidden'
                  ? 'Access Blocked (403 Forbidden)'
                  : errorType === 'not_found'
                  ? 'Invalid / Revoked QR (404 Not Found)'
                  : 'Resolution Error'}
              </p>
              <p className="leading-relaxed">{resolveError}</p>
              {errorType === 'forbidden' && (
                <p className="text-[11px] font-semibold text-rose-800 pt-1">
                  Doctors in 'pending' status cannot decrypt or view patient records until approved by a hospital administrator.
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* 1. HTML5 Camera QR Scanner & Manual Fallback Component */}
      <QRScanner
        onScanSuccess={handleResolveQR}
        isResolving={isResolving}
        role={currentRole}
        demoToken={demoToken}
      />

      {/* 2. Responder Security Notice */}
      <Card className="p-4 border border-slate-200 bg-slate-50 flex items-start gap-3">
        <Info className="w-5 h-5 text-lifelink-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h4 className="font-bold text-slate-800">Authorization Enforcement</h4>
          <p className="text-slate-600 leading-relaxed">
            All scan resolutions are cryptographically verified and recorded in the patient's immutable audit log. Paramedics receive vital triage summaries, while verified doctors receive comprehensive medical history.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default ParamedicScanner;
