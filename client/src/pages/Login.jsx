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
  Calendar,
  FileText,
  Building,
  CreditCard,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Info,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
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

  // Auth Mode: 'register' | 'login'
  const [authMode, setAuthMode] = useState(() =>
    ['login', 'register'].includes(initialMode) ? initialMode : 'login'
  );

  // Role: 'patient' | 'doctor' | 'paramedic'
  const [role, setRole] = useState(() =>
    ['patient', 'doctor', 'paramedic'].includes(initialRole) ? initialRole : 'patient'
  );

  // Registration Journey Step: 'form' | 'verify'
  const [journeyStep, setJourneyStep] = useState('form');

  // Patient Verification Method: 'aadhaar' | 'pan'
  const [patientVerificationMethod, setPatientVerificationMethod] = useState('aadhaar');

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [passwordValue, setPasswordValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Doctor-specific fields
  const [medicalRegNumber, setMedicalRegNumber] = useState('');
  const [specialization, setSpecialization] = useState('Emergency Medicine');
  const [hospitalName, setHospitalName] = useState('');

  // Paramedic-specific fields
  const [badgeNumber, setBadgeNumber] = useState('');
  const [organization, setOrganization] = useState('');

  // Login-specific fields
  const [loginMethod, setLoginMethod] = useState('otp'); // 'otp' | 'password'
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [otpStep, setOtpStep] = useState('request'); // 'request' | 'verify'
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

  // Feedback & Loading
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [registeredUser, setRegisteredUser] = useState(null);

  // Update role/mode when query params change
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
    setJourneyStep('form');
    setOtpStep('request');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleModeChange = (mode) => {
    setAuthMode(mode);
    setJourneyStep('form');
    setOtpStep('request');
    setErrorMsg('');
    setSuccessMsg('');
  };

  /**
   * Handle Registration Submission (Dispatches Real Email OTP)
   */
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full legal name.');
      return;
    }
    if (!emailAddress.trim() || !emailAddress.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!mobileNumber.trim()) {
      setErrorMsg('Please enter your mobile number.');
      return;
    }
    if (!passwordValue || passwordValue.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (role === 'doctor') {
      if (!medicalRegNumber.trim()) {
        setErrorMsg('Please enter your Medical Registration Number.');
        return;
      }
      if (!agreeTerms) {
        setErrorMsg('Please agree to the Terms & Conditions.');
        return;
      }
    }

    if (role === 'paramedic') {
      if (!badgeNumber.trim()) {
        setErrorMsg('Please enter your EMS Badge / Responder ID.');
        return;
      }
    }

    setIsLoading(true);

    try {
      const payload = {
        email: emailAddress.trim().toLowerCase(),
        role,
        purpose: `register_${role}`,
        metadata: {
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          password: passwordValue,
          dateOfBirth: dateOfBirth || undefined,
          medicalRegistrationNumber: medicalRegNumber.trim() || undefined,
          specialization,
          hospitalName: hospitalName.trim() || 'City Care Hospital',
          badgeNumber: badgeNumber.trim() || undefined,
          organization: organization.trim() || 'City 108 Emergency Service',
        },
      };

      const res = await authService.sendOtp(payload);

      if (res?.success) {
        setJourneyStep('verify');
        setOtpCode('');
        setResendCountdown(60);
        setSuccessMsg(res.message || `Verification code sent to ${emailAddress.trim()}`);
        if (res.data?.demoOtp) {
          setDemoOtpHint(res.data.demoOtp);
        }
      } else {
        throw new Error(res?.message || 'Failed to dispatch verification code.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please check your details.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle Verify Registration OTP (Activates Account & Takes User to Login)
   */
  const handleVerifyRegistrationOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (otpCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await authService.verifyOtp({
        email: emailAddress.trim().toLowerCase(),
        otp: otpCode.trim(),
        purpose: `register_${role}`,
      });

      if (res?.success) {
        setSuccessMsg('Account registered and verified successfully! Please log in with your email and password.');
        setAuthMode('login');
        setLoginMethod('password');
        setLoginIdentifier(emailAddress.trim().toLowerCase());
        setPasswordValue('');
        setOtpCode('');
        setDemoOtpHint('');
        setJourneyStep('form');
      } else {
        throw new Error(res?.message || 'Invalid verification code.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Verification failed. Please check the OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Resend Registration OTP
   */
  const handleResendRegistrationOtp = async () => {
    if (resendCountdown > 0 || isLoading) return;
    setErrorMsg('');
    setIsLoading(true);

    try {
      const payload = {
        email: emailAddress.trim().toLowerCase(),
        role,
        purpose: `register_${role}`,
        metadata: {
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          password: passwordValue,
          dateOfBirth: dateOfBirth || undefined,
          medicalRegistrationNumber: medicalRegNumber.trim() || undefined,
          specialization,
          hospitalName: hospitalName.trim() || 'City Care Hospital',
          badgeNumber: badgeNumber.trim() || undefined,
          organization: organization.trim() || 'City 108 Emergency Service',
        },
      };

      const res = await authService.sendOtp(payload);
      if (res?.success) {
        setResendCountdown(60);
        setSuccessMsg(res.message || 'New verification code sent to your email.');
        if (res.data?.demoOtp) {
          setDemoOtpHint(res.data.demoOtp);
        }
      } else {
        throw new Error(res?.message || 'Failed to resend code.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to resend verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle Password Login
   */
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!loginIdentifier.trim() || !passwordValue) {
      setErrorMsg('Please enter your email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await login(role, {
        identifier: loginIdentifier.trim(),
        password: passwordValue,
      });

      if (res?.success) {
        if (redirectTarget) {
          navigate(redirectTarget);
        } else if (role === 'doctor') {
          navigate('/doctor-dashboard');
        } else if (role === 'paramedic') {
          navigate('/paramedic-scan');
        } else {
          // Requirement 3: Patient -> Patient Information page
          navigate('/medical-info');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Invalid credentials. Please verify your email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle Request OTP for Login
   */
  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const targetContact = loginIdentifier.trim();
    if (!targetContact) {
      setErrorMsg('Please enter your mobile number or email address.');
      return;
    }

    const isEmail = targetContact.includes('@');
    setIsLoading(true);

    try {
      const payload = isEmail
        ? { email: targetContact.toLowerCase(), role, purpose: 'login' }
        : { mobileNumber: targetContact, role, purpose: 'login' };

      const res = await authService.sendOtp(payload);

      if (res?.success) {
        setOtpStep('verify');
        setResendCountdown(30);
        setSuccessMsg(res.message || 'Verification code dispatched successfully.');
        if (res.data?.demoOtp) {
          setDemoOtpHint(res.data.demoOtp);
        }
      } else {
        throw new Error(res?.message || 'Failed to dispatch verification code.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle Verify OTP for Login
   */
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (otpCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setIsLoading(true);

    try {
      const isEmail = loginIdentifier.includes('@');
      const payload = isEmail
        ? { email: loginIdentifier.toLowerCase(), otp: otpCode, purpose: 'login' }
        : { mobileNumber: loginIdentifier.trim(), otp: otpCode, purpose: 'login' };

      const res = await authService.verifyOtp(payload);

      if (res?.success && res.data?.token) {
        loginWithOtp({
          user: res.data.user,
          token: res.data.token,
          medicalProfile: res.data.medicalProfile,
        });

        if (redirectTarget) {
          navigate(redirectTarget);
        } else if (res.data.user?.role === 'doctor') {
          navigate('/doctor-dashboard');
        } else if (res.data.user?.role === 'paramedic') {
          navigate('/paramedic-scan');
        } else {
          // Requirement 3: Patient -> Patient Information page
          navigate('/medical-info');
        }
      } else {
        throw new Error(res?.message || 'Invalid verification code.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Verification failed. Please check the OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  /* =====================================================================
   * SCREEN: STEP 2 - REAL GMAIL OTP REGISTRATION VERIFICATION
   * ===================================================================== */
  if (authMode === 'register' && journeyStep === 'verify') {
    return (
      <div className="max-w-md mx-auto py-2 px-3 sm:px-0 space-y-4">
        <PageHeader
          title="Verify Your Email"
          onBack={() => setJourneyStep('form')}
        />

        <div className="space-y-4 pt-1">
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

          <Card className="p-5 border border-slate-200 bg-white space-y-4 shadow-sm">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 mx-auto rounded-full bg-sky-50 text-lifelink-600 flex items-center justify-center">
                <Mail className="w-6 h-6" />
              </div>
              <h2 className="text-base font-extrabold text-slate-900 mt-2">
                Enter Verification Code
              </h2>
              <p className="text-xs text-slate-500">
                We sent a 6-digit verification code to <strong className="text-slate-800">{emailAddress}</strong>
              </p>
              <p className="text-[11px] text-slate-400">
                Single-use code • Expires in 5 minutes
              </p>
            </div>

            {demoOtpHint && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-center space-y-1">
                <span className="text-[10px] uppercase font-bold text-lifelink-700 bg-sky-100 px-2 py-0.5 rounded-full">
                  Test Verification Code
                </span>
                <div className="text-xl font-mono font-extrabold text-lifelink-800 tracking-widest mt-1">
                  {demoOtpHint}
                </div>
              </div>
            )}

            <form onSubmit={handleVerifyRegistrationOtp} className="space-y-4">
              <div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="• • • • • •"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-2xl font-mono font-bold tracking-widest py-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600"
                  autoFocus
                  required
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={isLoading || otpCode.length !== 6}
                className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-3 text-sm rounded-xl"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verifying...
                  </span>
                ) : (
                  'Verify & Complete Registration'
                )}
              </Button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setJourneyStep('form')}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900"
                >
                  ← Edit Details
                </button>

                <button
                  type="button"
                  disabled={resendCountdown > 0 || isLoading}
                  onClick={handleResendRegistrationOtp}
                  className="text-xs font-bold text-lifelink-600 hover:text-lifelink-700 disabled:opacity-50"
                >
                  {resendCountdown > 0
                    ? `Resend in ${resendCountdown}s`
                    : 'Resend Code'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }



  /* =====================================================================
   * SCREEN: STEP 1 - REGISTRATION & LOGIN FORMS (Board 1 & 2 Screen 1)
   * ===================================================================== */
  return (
    <div className="max-w-md mx-auto py-2 px-3 sm:px-0 space-y-4">
      {/* Brand Logo & Name Header */}
      <div className="flex items-center justify-center gap-2 pt-2 pb-1">
        <div className="w-8 h-8 rounded-lg bg-lifelink-600 text-white flex items-center justify-center shadow-sm">
          <HeartPulse className="w-5 h-5" />
        </div>
        <span className="text-xl font-extrabold text-lifelink-600 tracking-tight">
          LifeLink
        </span>
      </div>

      {/* Role Switcher Pill Bar */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
        <button
          type="button"
          onClick={() => handleRoleChange('patient')}
          className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all ${
            role === 'patient'
              ? 'bg-white text-lifelink-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Patient
        </button>
        <button
          type="button"
          onClick={() => handleRoleChange('doctor')}
          className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all ${
            role === 'doctor'
              ? 'bg-white text-lifelink-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          Doctor
        </button>
        <button
          type="button"
          onClick={() => handleRoleChange('paramedic')}
          className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all ${
            role === 'paramedic'
              ? 'bg-white text-lifelink-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Ambulance className="w-3.5 h-3.5" />
          Paramedic
        </button>
      </div>

      {/* Title & Subtitle */}
      <div className="text-left space-y-0.5 pt-1">
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          {authMode === 'register'
            ? role === 'doctor'
              ? 'Doctor Registration'
              : role === 'paramedic'
              ? 'Paramedic Registration'
              : 'Create Your Account'
            : 'Welcome Back'}
        </h1>
        <p className="text-xs text-slate-500">
          {authMode === 'register'
            ? role === 'doctor'
              ? 'Create your professional account to save lives'
              : role === 'paramedic'
              ? 'First responder account for emergency triage'
              : 'Join LifeLink to manage your health securely'
            : `Sign in to access your ${role} emergency portal`}
        </p>
      </div>

      {/* Notifications */}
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

      {/* MAIN REGISTRATION FORM */}
      {authMode === 'register' ? (
        <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
          {/* Full Name */}
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1 block">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={
                  role === 'doctor'
                    ? 'Dr. Amit Deshmukh'
                    : role === 'paramedic'
                    ? 'Rohit Patil'
                    : 'Rahul Sharma'
                }
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                required
              />
            </div>
          </div>

          {/* Patient: Date of Birth */}
          {role === 'patient' && (
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                Date of Birth
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium text-slate-700"
                />
              </div>
            </div>
          )}

          {/* Doctor: Medical Registration Number */}
          {role === 'doctor' && (
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                Medical Registration Number
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="MCI/123456"
                  value={medicalRegNumber}
                  onChange={(e) => setMedicalRegNumber(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                  required
                />
              </div>
            </div>
          )}

          {/* Doctor: Specialization */}
          {role === 'doctor' && (
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                Specialization
              </label>
              <div className="relative">
                <Stethoscope className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium text-slate-700"
                >
                  <option value="Emergency Medicine">Emergency Medicine</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="General Medicine">General Medicine</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Orthopedics">Orthopedics</option>
                  <option value="Neurology">Neurology</option>
                  <option value="General Surgery">General Surgery</option>
                </select>
              </div>
            </div>
          )}

          {/* Doctor: Hospital / Clinic Name */}
          {role === 'doctor' && (
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                Hospital / Clinic Name
              </label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="City Care Hospital"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                />
              </div>
            </div>
          )}

          {/* Paramedic: Badge Number & Organization */}
          {role === 'paramedic' && (
            <>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">
                  EMS Badge / Responder ID
                </label>
                <div className="relative">
                  <Ambulance className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="EMS-99201"
                    value={badgeNumber}
                    onChange={(e) => setBadgeNumber(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">
                  Ambulance / Response Organization
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="City 108 Emergency Service"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                  />
                </div>
              </div>
            </>
          )}

          {/* Mobile Number */}
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1 block">
              Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                required
              />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1 block">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                placeholder={role === 'doctor' ? 'amit.deshmukh@gmail.com' : 'rahul.sharma@gmail.com'}
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                required
              />
            </div>
          </div>

          {/* Create Password */}
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1 block">
              Create Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
                className="w-full pl-9 pr-10 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Terms & Conditions Checkbox (Doctor) */}
          {role === 'doctor' && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="termsCheck"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 rounded text-lifelink-600 focus:ring-lifelink-500"
              />
              <label htmlFor="termsCheck" className="text-xs text-slate-600 select-none">
                I agree to the{' '}
                <span className="text-lifelink-600 font-bold hover:underline cursor-pointer">
                  Terms & Conditions
                </span>
              </label>
            </div>
          )}

          {/* Register Action Button */}
          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={isLoading}
              className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-3 text-sm rounded-xl"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Account...
                </span>
              ) : (
                'Register'
              )}
            </Button>
          </div>

          {/* Bottom Switch to Login */}
          <div className="text-center pt-2">
            <p className="text-xs text-slate-500">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => handleModeChange('login')}
                className="text-lifelink-600 font-bold hover:underline"
              >
                Login
              </button>
            </p>
          </div>
        </form>
      ) : (
        /* =====================================================================
         * MAIN LOGIN FORM
         * ===================================================================== */
        <div className="space-y-4">
          {/* Method Selector: OTP vs Password */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-700">Sign In Method</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('otp');
                  setOtpStep('request');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                  loginMethod === 'otp'
                    ? 'bg-lifelink-600 text-white'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                Live OTP
              </button>
              <button
                type="button"
                onClick={() => setLoginMethod('password')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                  loginMethod === 'password'
                    ? 'bg-lifelink-600 text-white'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                Password
              </button>
            </div>
          </div>

          {loginMethod === 'password' ? (
            /* Password Login */
            <form onSubmit={handlePasswordLogin} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">
                  Mobile Number or Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. +91 98765 43210 or email"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={passwordValue}
                    onChange={(e) => setPasswordValue(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  disabled={isLoading}
                  className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-3 text-sm rounded-xl"
                >
                  {isLoading ? 'Authenticating...' : 'Login'}
                </Button>
              </div>

              <div className="text-center pt-2">
                <p className="text-xs text-slate-500">
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => handleModeChange('register')}
                    className="text-lifelink-600 font-bold hover:underline"
                  >
                    Register
                  </button>
                </p>
              </div>
            </form>
          ) : (
            /* Live OTP Login */
            <div>
              {otpStep === 'request' ? (
                <form onSubmit={handleRequestOtp} className="space-y-3.5">
                  <div>
                    <label className="text-xs font-bold text-slate-700 mb-1 block">
                      Mobile Number or Email
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="e.g. +91 98765 43210 or name@example.com"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                        required
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      A single-use 6-digit verification code will be dispatched.
                    </p>
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      disabled={isLoading}
                      className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-3 text-sm rounded-xl"
                    >
                      {isLoading ? 'Dispatching Code...' : 'Send Verification Code'}
                    </Button>
                  </div>

                  <div className="text-center pt-2">
                    <p className="text-xs text-slate-500">
                      Don't have an account?{' '}
                      <button
                        type="button"
                        onClick={() => handleModeChange('register')}
                        className="text-lifelink-600 font-bold hover:underline"
                      >
                        Register
                      </button>
                    </p>
                  </div>
                </form>
              ) : (
                /* Step 2: Verify OTP Code */
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="text-center space-y-1">
                    <h3 className="text-sm font-bold text-slate-800">
                      Enter Verification Code
                    </h3>
                    <p className="text-xs text-slate-500">
                      Dispatched to <strong className="text-slate-800">{loginIdentifier}</strong>
                    </p>
                  </div>

                  {/* Demo Presentation Code Hint */}
                  {demoOtpHint && (
                    <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-center space-y-1">
                      <span className="text-[10px] uppercase font-bold text-lifelink-700 bg-sky-100 px-2 py-0.5 rounded-full">
                        Demo Presentation Code
                      </span>
                      <div className="text-xl font-mono font-extrabold text-lifelink-800 tracking-widest mt-1">
                        {demoOtpHint}
                      </div>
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
                      className="w-full text-center text-2xl font-mono font-bold tracking-widest py-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600"
                      autoFocus
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      disabled={isLoading || otpCode.length !== 6}
                      className="bg-lifelink-600 hover:bg-lifelink-700 font-bold py-3 text-sm rounded-xl"
                    >
                      {isLoading ? 'Verifying...' : 'Verify & Continue'}
                    </Button>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setOtpStep('request')}
                        className="text-xs font-bold text-slate-600 hover:text-slate-900"
                      >
                        ← Change Identifier
                      </button>

                      <button
                        type="button"
                        disabled={resendCountdown > 0 || isLoading}
                        onClick={handleRequestOtp}
                        className="text-xs font-bold text-lifelink-600 hover:text-lifelink-700 disabled:opacity-50"
                      >
                        {resendCountdown > 0
                          ? `Resend in ${resendCountdown}s`
                          : 'Resend Code'}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Login;
