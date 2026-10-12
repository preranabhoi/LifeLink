import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Info,
  Loader2,
  Sparkles,
  Lock,
  UserCheck,
} from 'lucide-react';
import Card from './Card';
import Badge from './Badge';
import Button from './Button';
import { patientService } from '../../services/patientService';

export const DemoIdentityVerificationCard = ({
  user = {},
  onStatusUpdated = () => {},
  className = '',
}) => {
  const [loading, setLoading] = useState(false);
  const [confirmedFictional, setConfirmedFictional] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const status = user.identityVerificationStatus || 'not_started';
  const isDemoVerified = status === 'demo_verified';
  const isPendingReview = status === 'pending_review';
  const isNotStarted = status === 'not_started';

  const handleCompleteDemoVerification = async () => {
    if (!confirmedFictional && isNotStarted) {
      setFeedback({
        type: 'error',
        message:
          'Please check the confirmation box acknowledging this is a fictional demo identity step.',
      });
      return;
    }

    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      const res = await patientService.verifyDemoIdentity();
      if (res?.success) {
        setFeedback({
          type: 'success',
          message:
            'Demo identity confirmation completed! (Notice: Prototype demo only — not verified by UIDAI).',
        });
        if (onStatusUpdated) {
          onStatusUpdated('demo_verified');
        }
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to complete demo verification.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className={`p-5 border-2 border-amber-200 bg-amber-50/40 space-y-4 ${className}`}>
      {/* 1. Prominent Mandatory Disclaimer Banner (Requirement 3) */}
      <div className="flex items-start gap-3 p-3 bg-amber-100/80 border border-amber-300/80 rounded-2xl text-amber-950">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs space-y-0.5">
          <p className="font-extrabold uppercase tracking-wide text-amber-900">
            Demo Verification Only — Not Verified by UIDAI
          </p>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            LifeLink does not have an official UIDAI integration. This prototype demonstrates emergency health access using purely simulated test identities. Real government identity documents, Aadhaar numbers, and OTPs are never collected or stored.
          </p>
        </div>
      </div>

      {/* 2. Honest Verification Status Header (Requirements 1 & 2) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            Identity Verification Status
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Prototype Identity Tier: <span className="font-mono font-bold text-slate-700">{user.fullName || 'Registered User'}</span>
          </p>
        </div>

        <div>
          <Badge
            variant={
              isDemoVerified
                ? 'green'
                : isPendingReview
                ? 'blue'
                : 'amber'
            }
            size="md"
            icon={isDemoVerified ? ShieldCheck : ShieldAlert}
          >
            {isDemoVerified
              ? 'Demo Verified (Prototype)'
              : isPendingReview
              ? 'Pending Review'
              : 'Not Started (Demo Mode)'}
          </Badge>
        </div>
      </div>

      {/* Status Feedback Message */}
      {feedback.message && (
        <div
          className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-rose-50 text-rose-900 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* 3. Fictional Test Identity Confirmation Box (Requirements 4, 5, 8) */}
      {isNotStarted ? (
        <div className="p-4 bg-white rounded-2xl border border-amber-200 space-y-3">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Fictional Demo Persona Confirmation Step
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              In this demo flow, clicking below simulates the user identity verification process for emergency responder testing without asking for real Aadhaar credentials.
            </p>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={confirmedFictional}
              onChange={(e) => setConfirmedFictional(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded text-lifelink-600 focus:ring-lifelink-500 border-slate-300"
            />
            <span className="text-[11px] text-slate-600 leading-snug select-none">
              I understand this is a fictional prototype confirmation only and does <strong>not</strong> perform government UIDAI or Aadhaar verification.
            </span>
          </label>

          <div className="pt-2">
            <Button
              variant="primary"
              size="sm"
              disabled={loading}
              onClick={handleCompleteDemoVerification}
              icon={loading ? Loader2 : UserCheck}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              {loading ? 'Confirming...' : 'Confirm Demo Persona / Test Identity'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-white rounded-2xl border border-emerald-200 space-y-2">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Prototype Demo Confirmation Complete</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            This account has completed the in-app prototype confirmation. This status is strictly used to demonstrate the patient identity badge in the UI and does not grant doctor clinical authorization.
          </p>
          <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>Official UIDAI Verified: <strong className="text-rose-700">No (Demo only)</strong></span>
            <span>Method: <strong className="text-slate-700">In-App Simulation</strong></span>
          </div>
        </div>
      )}
    </Card>
  );
};

export default DemoIdentityVerificationCard;
