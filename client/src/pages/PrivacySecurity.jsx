import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Eye,
  Key,
  Server,
  AlertTriangle,
  ArrowLeft,
  FileCheck,
  Smartphone,
} from 'lucide-react';
import Card from '../components/common/Card';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';

export const PrivacySecurity = () => {
  const navigate = useNavigate();

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-2 sm:px-0">
      <PageHeader
        title="Privacy & Security Architecture"
        subtitle="How LifeLink safeguards your emergency health records"
        backTo="/patient-dashboard"
      />

      {/* 1. Cryptographic Zero-PII QR Guarantee */}
      <Card className="p-5 border border-slate-200 bg-white space-y-2.5">
        <div className="flex items-center gap-2.5 text-lifelink-700">
          <div className="w-9 h-9 rounded-xl bg-lifelink-50 border border-lifelink-100 flex items-center justify-center">
            <Lock className="w-5 h-5 text-lifelink-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            Zero Data Embedded in QR Matrix
          </h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Unlike ordinary QR codes that directly encode plaintext personal records, your LifeLink emergency QR encodes <strong>only an opaque, cryptographically random token</strong>. If an unauthorized bystander photographs or scans your QR, they receive zero medical records, zero blood group details, and zero Aadhaar or contact numbers.
        </p>
      </Card>

      {/* 2. Role-Based Access Control (RBAC) */}
      <Card className="p-5 border border-slate-200 bg-white space-y-2.5">
        <div className="flex items-center gap-2.5 text-emerald-700">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
            <Key className="w-5 h-5 text-emerald-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            Strict Two-Tier Role Authorization
          </h3>
        </div>
        <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
          <li>
            <strong>Paramedics / First Responders:</strong> Receive exclusively critical emergency fields needed for immediate roadside triage (allergies, blood group, critical conditions, emergency contact).
          </li>
          <li>
            <strong>Approved Doctors:</strong> Receive comprehensive clinical records (complete medical history, surgical history, diagnostic lab reports).
          </li>
          <li>
            <strong>Pending or Unverified Responders:</strong> Strictly blocked (HTTP 403 Forbidden) from retrieving patient medical records until approved by an administrator.
          </li>
        </ul>
      </Card>

      {/* 3. Mandatory Audit Logging */}
      <Card className="p-5 border border-slate-200 bg-white space-y-2.5">
        <div className="flex items-center gap-2.5 text-purple-700">
          <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center">
            <Eye className="w-5 h-5 text-purple-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            Immutable Audit Trail
          </h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Every time your QR code is submitted to our gateway, the server records the authenticated responder's name, professional credentials, timestamp, and purpose. Patients have full access to inspect this log at any time under the <strong>Audit Trail</strong> tab.
        </p>
      </Card>

      {/* 4. Instant Token Rotation & Revocation */}
      <Card className="p-5 border border-slate-200 bg-white space-y-2.5">
        <div className="flex items-center gap-2.5 text-amber-700">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center">
            <Server className="w-5 h-5 text-amber-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            Instant Revocation &amp; Rotation
          </h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          If you ever lose a physical card or want to invalidate an old QR code, tap <em>"Rotate / Regenerate QR"</em> or <em>"Revoke QR Access"</em>. The old token is instantaneously destroyed on the server and will return an error to anyone attempting to scan it.
        </p>
      </Card>

      {/* 5. Honest Identity Verification Disclaimer */}
      <Card className="p-4 border border-amber-200 bg-amber-50/70 space-y-2 text-xs">
        <div className="flex items-center gap-2 text-amber-900 font-bold">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Demo Verification Transparency</span>
        </div>
        <p className="text-amber-800 leading-relaxed">
          LifeLink currently runs a <strong>demo identity simulation</strong>. It is not an official integration with UIDAI, DigiLocker, or government Aadhaar services. No real Aadhaar OTPs, biometric data, or identity documents are collected or verified.
        </p>
      </Card>

      {/* Return button */}
      <div className="pt-2">
        <Button
          variant="outline"
          size="md"
          fullWidth
          icon={ArrowLeft}
          onClick={() => navigate(-1)}
        >
          Go Back
        </Button>
      </div>
    </div>
  );
};

export default PrivacySecurity;
