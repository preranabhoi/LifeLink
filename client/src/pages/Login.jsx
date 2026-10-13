import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  HeartPulse,
  User,
  Stethoscope,
  Ambulance,
  Lock,
  Phone,
  Mail,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  Building,
  KeyRound,
  RotateCcw,
  Sparkles,
  Info,
  CheckSquare,
  Square,
} from 'lucide-react';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';

export const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithOtp } = useAuth();

  // Parse query parameters
  const searchParams = new URLSearchParams(location.search);
  const initialRole = searchParams.get('role') || 'patient';
  const initialMode = searchParams.get('mode') || 'login';
  const redirectTarget = searchParams.get('redirect') || '';

  // Auth Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState(() =>
    ['login', 'register'].includes(initialMode) ? initialMode : 'login'
  );

  // Role: 'patient' | 'doctor' | 'paramedic'
  const [role, setRole] = useState(() =>
    ['patient', 'doctor', 'paramedic'].includes(initialRole) ? initialRole : 'patient'
  );

  // Verification Channel: 'sms' | 'email'
  const [channel, setChannel] = useState('sms');

  // OTP Step: 'input_details' | 'verify_otp' | 'doctor_pending'
  const [otpStep, setOtpStep] = useState('input_details');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

  // Form Fields
  const [mobileNumber, setMobileNumber] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [fullName, setFullName] = useState('');
  const [patientConsent, setPatientConsent] = useState(false);

  // Doctor-specific fields
  const [medicalRegNumber, setMedicalRegNumber] = useState('');
  const [stateMedicalCouncil, setStateMedicalCouncil] = useState('Maharashtra Medical Council');
  const [specialization, setSpecialization] = useState('Emergency Medicine');
  const [hospitalName, setHospitalName] = useState('');

  // Paramedic-specific fields
  const [badgeNumber, setBadgeNumber] = useState('');
  const [organization, setOrganization] = useState('');

  // Password fallback mode
  const [authMethod, setAuthMethod] = useState('otp'); // 'otp' | 'password'
  const [passwordIdentifier, setPasswordIdentifier] = useState('');
  const [passwordValue, setPasswordValue] = useState('');

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [providerDiagnostics, setProviderDiagnostics] = useState(null);

  // Fetch provider status on mount
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await authService.getProviderStatus();
        if (res?.success && res.data) {
          setProviderDiagnostics(res.data);
        }
      } catch (err) {
        // Safe fallback
      }
    };
    fetchStatus();
  }, []);

  // Update role/mode when URL params change
  useEffect(() => {
    const r = searchParams.get('role');
    const m = searchParams.get('mode');
    if (r && ['patient', 'doctor', 'paramedic'].includes(r)) setRole(r);
    if (m && ['login', 'register'].includes(m)) setAuthMode(m);
  }, [location.search]);

  // Resend Countdown Timer
  useEffect(() => {
    let timer;
    if (resendCountdown > 0) {
      timer = setTimeout(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    setOtpStep('input_details');
    setErrorMsg('');
    setSuccessMsg('');
    setOtpCode('');
  };

  const handleModeChange = (mode) => {
    setAuthMode(mode);
    setOtpStep('input_details');
    setErrorMsg('');
    setSuccessMsg('');
    setOtpCode('');
  };

  // 1. STEP 1: Request OTP
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanMobile = mobileNumber.replace(/[^\d+]/g, '').trim();
    const cleanEmail = emailAddress.trim().toLowerCase();

    if (channel === 'sms') {
      if (!cleanMobile || cleanMobile.length < 10) {
        setErrorMsg('Please enter a valid 10-15 digit mobile number.');
        return;
      }
    } else {
      if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }

    if (authMode === 'register') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full legal name.');
        return;
      }
      if (role === 'patient' && !patientConsent) {
        setErrorMsg('Please consent to the emergency medical data usage policy.');
        return;
      }
      if (role === 'doctor') {
        if (!medicalRegNumber.trim()) {
          setErrorMsg('Medical Registration Number is required.');
          return;
        }
        if (!stateMedicalCouncil.trim()) {
          setErrorMsg('State Medical Council or licensing authority is required.');
          return;
        }
      }
      if (role === 'paramedic' && !badgeNumber.trim()) {
        setErrorMsg('EMS badge or responder identification number is required.');
        return;
      }
    }

    setIsLoading(true);

    try {
      const purpose =
        authMode === 'login'
          ? 'login'
          : role === 'doctor'
          ? 'register_doctor'
          : role === 'paramedic'
          ? 'register_paramedic'
          : 'register_patient';

      const metadata = {
        fullName: fullName.trim(),
        email: cleanEmail || undefined,
        mobileNumber: cleanMobile || undefined,
        consentGiven: patientConsent,
        medicalRegistrationNumber: medicalRegNumber.trim() || undefined,
        stateMedicalCouncil: stateMedicalCouncil.trim() || undefined,
        specialization: specialization.trim() || undefined,
        hospitalName: hospitalName.trim() || undefined,
        badgeNumber: badgeNumber.trim() || undefined,
        organization: organization.trim() || undefined,
      };

      const payload = {
        channel,
        mobileNumber: channel === 'sms' ? cleanMobile : cleanMobile || undefined,
        email: channel === 'email' ? cleanEmail : cleanEmail || undefined,
        identifier: channel === 'email' ? cleanEmail : cleanMobile,
        role,
        purpose,
        metadata,
      };

      const res = await authService.sendOtp(payload);
      setIsLoading(false);

      if (res?.success) {
        setOtpStep('verify_otp');
        setResendCountdown(res.data?.resendAfterSeconds || 60);
        if (res.data?.demoOtp) {
          setDemoOtpHint(res.data.demoOtp);
        }
        setSuccessMsg(res.message || `Verification code sent via ${channel.toUpperCase()}`);
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(
        err.message ||
          `Failed to dispatch verification code via ${channel.toUpperCase()}. Please check your connection.`
      );
    }
  };

  // 2. STEP 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanOtp = otpCode.trim();
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setErrorMsg('Please enter the complete 6-digit verification code.');
      return;
    }

    setIsLoading(true);

    try {
      const purpose =
        authMode === 'login'
          ? 'login'
          : role === 'doctor'
          ? 'register_doctor'
          : role === 'paramedic'
          ? 'register_paramedic'
          : 'register_patient';

      const cleanMobile = mobileNumber.replace(/[^\d+]/g, '').trim();
      const cleanEmail = emailAddress.trim().toLowerCase();

      const metadata = {
        fullName: fullName.trim(),
        email: cleanEmail || undefined,
        mobileNumber: cleanMobile || undefined,
        consentGiven: patientConsent,
        medicalRegistrationNumber: medicalRegNumber.trim() || undefined,
        stateMedicalCouncil: stateMedicalCouncil.trim() || undefined,
        specialization: specialization.trim() || undefined,
        hospitalName: hospitalName.trim() || undefined,
        badgeNumber: badgeNumber.trim() || undefined,
        organization: organization.trim() || undefined,
      };

      const payload = {
        channel,
        identifier: channel === 'email' ? cleanEmail : cleanMobile,
        mobileNumber: cleanMobile || undefined,
        email: cleanEmail || undefined,
        otp: cleanOtp,
        purpose,
        metadata,
      };

      const res = await authService.verifyOtp(payload);
      setIsLoading(false);

      if (res?.success && res.data?.token) {
        const user = res.data.user;
        loginWithOtp({
          user,
          token: res.data.token,
          medicalProfile: res.data.medicalProfile,
        });

        // If newly registered doctor is pending approval
        if (user.role === 'doctor' && user.doctorVerificationStatus === 'pending') {
          if (authMode === 'register') {
            setOtpStep('doctor_pending');
            return;
          }
        }

        // Navigate to intended redirect or dashboard
        if (redirectTarget) {
          navigate(redirectTarget);
        } else if (user.role === 'doctor') {
          navigate('/doctor-dashboard');
        } else if (user.role === 'paramedic') {
          navigate('/paramedic-scan');
        } else {
          navigate('/patient-dashboard');
        }
      } else {
        throw new Error('Verification completed but no active session was returned.');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(err.message || 'Invalid or expired verification code. Please retry.');
    }
  };

  // 3. Fallback Password Login
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!passwordIdentifier.trim() || !passwordValue) {
      setErrorMsg('Please enter both your identifier and password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await login(role, {
        identifier: passwordIdentifier.trim(),
        password: passwordValue,
      });
      setIsLoading(false);

      if (redirectTarget) {
        navigate(redirectTarget);
      } else if (role === 'doctor') {
        navigate('/doctor-dashboard');
      } else if (role === 'paramedic') {
        navigate('/paramedic-scan');
      } else {
        navigate('/patient-dashboard');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(err.message || 'Invalid credentials. Please verify your details.');
    }
  };

  // Pending Doctor Screen
  if (otpStep === 'doctor_pending') {
    return (
      <div className="max-w-md mx-auto py-6 px-3 space-y-5">
        <Card className="p-6 border-2 border-amber-300 bg-amber-50/50 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Doctor Account Pending Approval
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Your registration has been submitted successfully with Medical Council credentials{' '}
              <strong className="text-slate-900 font-semibold">{medicalRegNumber}</strong>.
            </p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-amber-200 text-left text-xs space-y-1.5 text-slate-700">
            <div className="flex items-center gap-1.5 font-bold text-amber-800">
              <Lock className="w-3.5 h-3.5" />
              Clinical Governance Protection
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Pending or unapproved accounts are strictly prohibited from scanning patient QRs or viewing emergency records until an authorized administrator verifies your license.
            </p>
          </div>
          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={() => navigate('/doctor-dashboard')}
            >
              Go to Doctor Dashboard
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate('/welcome')}
            >
              Back to Home
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto py-3 px-3 sm:px-0 space-y-4">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/welcome')}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Role Selection
        </button>
        <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200 uppercase tracking-wider">
          LifeLink PWA
        </span>
      </div>

      {/* Brand Header */}
      <div className="text-center space-y-1">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-sky-600 via-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-teal-700/20">
          <HeartPulse className="w-7 h-7" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          {role === 'patient'
            ? 'Patient Portal'
            : role === 'doctor'
            ? 'Physician Portal'
            : 'Paramedic Portal'}
        </h1>
        <p className="text-xs text-slate-500">
          {authMode === 'login'
            ? 'Sign in to access your secure emergency records'
            : `Create your verified ${role} account`}
        </p>
      </div>

      {/* Role Selection Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-2xl">
        <button
          type="button"
          onClick={() => handleRoleChange('patient')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${
            role === 'patient'
              ? 'bg-white text-teal-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Patient
        </button>
        <button
          type="button"
          onClick={() => handleRoleChange('doctor')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${
            role === 'doctor'
              ? 'bg-white text-sky-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          Doctor
        </button>
        <button
          type="button"
          onClick={() => handleRoleChange('paramedic')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${
            role === 'paramedic'
              ? 'bg-white text-amber-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Ambulance className="w-3.5 h-3.5" />
          Paramedic
        </button>
      </div>

      {/* Login vs Register Mode Toggle */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/80 rounded-xl text-xs font-bold">
        <button
          type="button"
          onClick={() => handleModeChange('login')}
          className={`py-1.5 rounded-lg transition-all ${
            authMode === 'login'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Sign In / Login
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('register')}
          className={`py-1.5 rounded-lg transition-all ${
            authMode === 'register'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Create Account / Register
        </button>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <div className="flex-1 font-medium">{errorMsg}</div>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <div className="flex-1 font-medium">{successMsg}</div>
        </div>
      )}

      {/* Main Authentication Card */}
      <Card className="p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4">
        {/* Method Selector: OTP vs Password */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="text-xs font-bold text-slate-800">
            Authentication Method
          </div>
          <div className="flex items-center gap-1 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setAuthMethod('otp')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                authMethod === 'otp'
                  ? 'bg-teal-600 text-white font-bold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Live OTP
            </button>
            <button
              type="button"
              onClick={() => setAuthMethod('password')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                authMethod === 'password'
                  ? 'bg-slate-800 text-white font-bold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Password
            </button>
          </div>
        </div>

        {/* Live OTP Workflow */}
        {authMethod === 'otp' ? (
          <div>
            {otpStep === 'input_details' ? (
              <form onSubmit={handleRequestOtp} className="space-y-3.5">
                {/* OTP Channel Selector: SMS vs Email */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Receive Verification Code Via:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setChannel('sms')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                        channel === 'sms'
                          ? 'bg-teal-50 text-teal-800 border-teal-500 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Mobile SMS
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannel('email')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                        channel === 'email'
                          ? 'bg-teal-50 text-teal-800 border-teal-500 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email Address
                    </button>
                  </div>
                </div>

                {/* Registration Extra Fields */}
                {authMode === 'register' && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="text-xs font-bold text-slate-700 mb-1 block">
                        Full Legal Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="text"
                        placeholder={role === 'doctor' ? 'Dr. Amit Deshmukh' : 'Aarav Mehta'}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>

                    {role === 'doctor' && (
                      <div className="space-y-3 p-3 bg-sky-50/50 rounded-xl border border-sky-100">
                        <div className="text-xs font-bold text-sky-900 flex items-center gap-1">
                          <Stethoscope className="w-3.5 h-3.5 text-sky-600" />
                          Medical Practitioner Credentials
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 mb-1 block">
                            Medical Registration Number <span className="text-red-500">*</span>
                          </label>
                          <Input
                            type="text"
                            placeholder="e.g. MMC-2018-884920"
                            value={medicalRegNumber}
                            onChange={(e) => setMedicalRegNumber(e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 mb-1 block">
                            State Medical Council / Licensing Authority <span className="text-red-500">*</span>
                          </label>
                          <Input
                            type="text"
                            placeholder="e.g. Maharashtra Medical Council"
                            value={stateMedicalCouncil}
                            onChange={(e) => setStateMedicalCouncil(e.target.value)}
                            required
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] font-bold text-slate-700 mb-1 block">
                              Specialization
                            </label>
                            <Input
                              type="text"
                              placeholder="Emergency Medicine"
                              value={specialization}
                              onChange={(e) => setSpecialization(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-slate-700 mb-1 block">
                              Hospital / Clinic
                            </label>
                            <Input
                              type="text"
                              placeholder="City General Hospital"
                              value={hospitalName}
                              onChange={(e) => setHospitalName(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {role === 'paramedic' && (
                      <div className="space-y-3 p-3 bg-amber-50/50 rounded-xl border border-amber-100">
                        <div className="text-xs font-bold text-amber-900 flex items-center gap-1">
                          <Ambulance className="w-3.5 h-3.5 text-amber-600" />
                          First Responder Credentials
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 mb-1 block">
                            EMS Badge / Responder ID <span className="text-red-500">*</span>
                          </label>
                          <Input
                            type="text"
                            placeholder="e.g. EMS-99201"
                            value={badgeNumber}
                            onChange={(e) => setBadgeNumber(e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 mb-1 block">
                            Ambulance / Response Organization
                          </label>
                          <Input
                            type="text"
                            placeholder="City 108 Emergency Service"
                            value={organization}
                            onChange={(e) => setOrganization(e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Primary Contact Input */}
                {channel === 'sms' ? (
                  <div>
                    <label className="text-xs font-bold text-slate-700 mb-1 block">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                        required
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      A single-use 6-digit OTP will be dispatched to this mobile number.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold text-slate-700 mb-1 block">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        placeholder="you@example.com"
                        value={emailAddress}
                        onChange={(e) => setEmailAddress(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                        required
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      A branded verification email will be dispatched to this address.
                    </p>
                  </div>
                )}

                {/* Consent checkbox for Patient registration */}
                {authMode === 'register' && role === 'patient' && (
                  <div
                    onClick={() => setPatientConsent(!patientConsent)}
                    className="flex items-start gap-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer select-none"
                  >
                    <div className="mt-0.5 text-teal-600 shrink-0">
                      {patientConsent ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <span className="text-xs text-slate-600 leading-relaxed">
                      I consent to LifeLink storing my emergency medical information and authorizing access to verified emergency responders when scanned.
                    </span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  disabled={isLoading}
                  className="mt-2"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Dispatching Verification Code...
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      Send Verification Code <ArrowRight className="w-4 h-4" />
                    </span>
                  )}
                </Button>
              </form>
            ) : (
              /* Step 2: Verify OTP */
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="text-center space-y-1">
                  <div className="text-xs font-bold text-slate-800">
                    Enter Verification Code
                  </div>
                  <p className="text-xs text-slate-500">
                    Sent to{' '}
                    <strong className="text-slate-800 font-bold">
                      {channel === 'email' ? emailAddress : mobileNumber}
                    </strong>
                  </p>
                </div>

                {/* Demo OTP Banner if in non-production */}
                {demoOtpHint && (
                  <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-center space-y-1">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-full">
                      Demo Presentation Mode
                    </span>
                    <div className="text-lg font-mono font-extrabold text-teal-900 tracking-widest mt-1">
                      {demoOtpHint}
                    </div>
                    <p className="text-[10px] text-teal-700">
                      Simulated OTP generated for testing without live SMS/SMTP gateway charges.
                    </p>
                  </div>
                )}

                <div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="• • • • • •"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-center text-2xl font-mono font-bold tracking-widest py-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    autoFocus
                    required
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 px-1">
                    <span>Valid for 5 minutes</span>
                    <span>Single-use code</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    disabled={isLoading || otpCode.length !== 6}
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Verifying Code...
                      </span>
                    ) : (
                      'Verify & Authenticate'
                    )}
                  </Button>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setOtpStep('input_details')}
                      className="text-xs font-bold text-slate-600 hover:text-slate-900"
                    >
                      ← Change {channel === 'email' ? 'Email' : 'Mobile'}
                    </button>

                    <button
                      type="button"
                      disabled={resendCountdown > 0 || isLoading}
                      onClick={handleRequestOtp}
                      className="text-xs font-bold text-teal-700 hover:text-teal-800 disabled:opacity-50"
                    >
                      {resendCountdown > 0
                        ? `Resend code in ${resendCountdown}s`
                        : 'Resend Verification Code'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        ) : (
          /* Password Fallback Mode */
          <form onSubmit={handlePasswordLogin} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                Identifier (Email, Mobile, or LifeLink ID)
              </label>
              <Input
                type="text"
                placeholder={role === 'doctor' ? 'doctor@lifelink.app' : '9876543210'}
                value={passwordIdentifier}
                onChange={(e) => setPasswordIdentifier(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                Password
              </label>
              <Input
                type="password"
                placeholder="••••••••"
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={isLoading}
            >
              {isLoading ? 'Authenticating...' : 'Sign In with Password'}
            </Button>
          </form>
        )}
      </Card>

      {/* Honest Provider Configuration Diagnostics */}
      {providerDiagnostics && (
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1.5">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span>Provider Diagnostics</span>
            <Badge variant="slate" size="sm">
              Live Config
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-slate-400">SMS Gateway:</span>{' '}
              <strong className="text-slate-700">
                {providerDiagnostics.sms?.isConfigured
                  ? `${providerDiagnostics.sms.provider} (Active)`
                  : 'Dev Simulated'}
              </strong>
            </div>
            <div>
              <span className="text-slate-400">Email Gateway:</span>{' '}
              <strong className="text-slate-700">
                {providerDiagnostics.email?.isConfigured
                  ? `${providerDiagnostics.email.provider} (Active)`
                  : 'Dev Simulated'}
              </strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
