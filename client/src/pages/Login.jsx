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

  // Auth Method: 'otp' (Primary PWA flow) | 'password' (Legacy / Admin fallback)
  const [authMethod, setAuthMethod] = useState('otp');

  // Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState('login');
  // Role: 'patient' | 'doctor' | 'paramedic'
  const [role, setRole] = useState('patient');

  // OTP Step: 'input_details' | 'verify_otp'
  const [otpStep, setOtpStep] = useState('input_details');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

  // Common Phone State
  const [mobileNumber, setMobileNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  // Doctor-specific registration fields
  const [medicalRegNumber, setMedicalRegNumber] = useState('');
  const [stateMedicalCouncil, setStateMedicalCouncil] = useState('Maharashtra Medical Council');
  const [specialization, setSpecialization] = useState('Emergency Medicine');
  const [hospitalName, setHospitalName] = useState('');

  // Paramedic-specific registration fields
  const [badgeNumber, setBadgeNumber] = useState('');
  const [organization, setOrganization] = useState('');

  // Password fallback state
  const [passwordIdentifier, setPasswordIdentifier] = useState('');
  const [passwordValue, setPasswordValue] = useState('');

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [aadhaarStatus, setAadhaarStatus] = useState(null);

  // Load Aadhaar provider status for honest presentation disclosure
  useEffect(() => {
    const fetchAadhaarInfo = async () => {
      try {
        const res = await authService.getAadhaarStatus();
        if (res?.success && res.data) {
          setAadhaarStatus(res.data);
        }
      } catch (err) {
        // Safe ignore
      }
    };
    fetchAadhaarInfo();
  }, []);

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
    if (!cleanMobile || cleanMobile.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (authMode === 'register') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full legal name.');
        return;
      }
      if (role === 'doctor' && (!medicalRegNumber.trim() || !stateMedicalCouncil.trim())) {
        setErrorMsg('Medical registration number and State Medical Council are required.');
        return;
      }
      if (role === 'paramedic' && !badgeNumber.trim()) {
        setErrorMsg('EMS badge number is required for paramedic accounts.');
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
        email: email.trim() || undefined,
        medicalRegistrationNumber: medicalRegNumber.trim() || undefined,
        stateMedicalCouncil: stateMedicalCouncil.trim() || undefined,
        specialization: specialization.trim() || undefined,
        hospitalName: hospitalName.trim() || undefined,
        badgeNumber: badgeNumber.trim() || undefined,
        organization: organization.trim() || undefined,
      };

      const res = await authService.sendOtp(cleanMobile, role, purpose, metadata);

      setIsLoading(false);
      if (res?.success) {
        setOtpStep('verify_otp');
        setResendCountdown(res.data?.resendAfterSeconds || 60);
        if (res.data?.demoOtp) {
          setDemoOtpHint(res.data.demoOtp);
        }
        setSuccessMsg(res.message || `Verification code sent to ${cleanMobile}`);
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(err.message || 'Failed to dispatch verification code. Please check your mobile number.');
    }
  };

  // 2. STEP 2: Verify OTP and Login / Register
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

      const metadata = {
        fullName: fullName.trim(),
        email: email.trim() || undefined,
        medicalRegistrationNumber: medicalRegNumber.trim() || undefined,
        stateMedicalCouncil: stateMedicalCouncil.trim() || undefined,
        specialization: specialization.trim() || undefined,
        hospitalName: hospitalName.trim() || undefined,
        badgeNumber: badgeNumber.trim() || undefined,
        organization: organization.trim() || undefined,
      };

      const cleanMobile = mobileNumber.replace(/[^\d+]/g, '').trim();
      const res = await authService.verifyOtp(cleanMobile, cleanOtp, purpose, metadata);

      setIsLoading(false);

      if (res?.success && res.data?.token) {
        loginWithOtp({
          user: res.data.user,
          token: res.data.token,
          medicalProfile: res.data.medicalProfile,
        });

        if (role === 'doctor') {
          navigate('/doctor-dashboard');
        } else if (role === 'paramedic') {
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

      if (role === 'doctor') {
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

  return (
    <div className="max-w-md mx-auto py-3 px-2 sm:px-0 space-y-4">
      {/* Brand Header */}
      <div className="text-center space-y-1">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 text-white flex items-center justify-center shadow-lg shadow-lifelink-600/20">
          <HeartPulse className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Life<span className="text-lifelink-600">Link</span>
        </h1>
        <p className="text-xs text-slate-500">
          {authMode === 'login'
            ? 'Instant mobile-verified emergency health access'
            : 'Register a new account on the LifeLink health network'}
        </p>
      </div>

      {/* Role Selection Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl">
        <button
          type="button"
          onClick={() => handleRoleChange('patient')}
          className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
            role === 'patient'
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Patient</span>
        </button>

        <button
          type="button"
          onClick={() => handleRoleChange('doctor')}
          className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
            role === 'doctor'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Stethoscope className="w-4 h-4" />
          <span>Doctor</span>
        </button>

        <button
          type="button"
          onClick={() => handleRoleChange('paramedic')}
          className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
            role === 'paramedic'
              ? 'bg-white text-amber-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Ambulance className="w-4 h-4" />
          <span>Paramedic</span>
        </button>
      </div>

      {/* Auth Mode Toggle Tabs (Sign In vs Register) */}
      <div className="p-1 bg-slate-200/80 rounded-xl grid grid-cols-2 gap-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => handleModeChange('login')}
          className={`py-2 rounded-lg transition-all ${
            authMode === 'login'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('register')}
          className={`py-2 rounded-lg transition-all ${
            authMode === 'register'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Feedback Messages */}
      {errorMsg && (
        <Card className="p-3 border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium">{errorMsg}</div>
        </Card>
      )}

      {successMsg && (
        <Card className="p-3 border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs flex items-start gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium">{successMsg}</div>
        </Card>
      )}

      {/* Main Authentication Card */}
      <Card className="p-5 border border-slate-200 shadow-sm space-y-4">
        {authMethod === 'otp' ? (
          otpStep === 'input_details' ? (
            /* STEP 1: Phone & Details Form */
            <form onSubmit={handleRequestOtp} className="space-y-3.5">
              <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {authMode === 'login'
                      ? `Sign In as ${role.toUpperCase()}`
                      : `Register as ${role.toUpperCase()}`}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    We will send a 6-digit verification code to your mobile phone
                  </p>
                </div>
                <Badge
                  variant={role === 'doctor' ? 'emerald' : role === 'paramedic' ? 'amber' : 'blue'}
                  size="sm"
                >
                  {role}
                </Badge>
              </div>

              {/* Registration Extra Fields */}
              {authMode === 'register' && (
                <>
                  <Input
                    label="Full Legal Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    required
                  />

                  {role === 'doctor' && (
                    <div className="space-y-3 p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                        <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Medical Credentials (Requires Admin Review)</span>
                      </div>
                      <Input
                        label="Medical Registration Number"
                        value={medicalRegNumber}
                        onChange={(e) => setMedicalRegNumber(e.target.value)}
                        placeholder="e.g. MMC-2021-998822"
                        required
                        helperText="Your state medical council practicing license number"
                      />
                      <Input
                        label="State Medical Council"
                        value={stateMedicalCouncil}
                        onChange={(e) => setStateMedicalCouncil(e.target.value)}
                        placeholder="e.g. Maharashtra Medical Council"
                        required
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          label="Specialization"
                          value={specialization}
                          onChange={(e) => setSpecialization(e.target.value)}
                          placeholder="e.g. Cardiology"
                        />
                        <Input
                          label="Hospital / Clinic"
                          value={hospitalName}
                          onChange={(e) => setHospitalName(e.target.value)}
                          placeholder="e.g. Ruby Clinic"
                        />
                      </div>
                    </div>
                  )}

                  {role === 'paramedic' && (
                    <div className="space-y-3 p-3 bg-amber-50/50 rounded-xl border border-amber-100">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                        <Ambulance className="w-3.5 h-3.5 text-amber-600" />
                        <span>EMS Responder Details</span>
                      </div>
                      <Input
                        label="EMS Badge Number"
                        value={badgeNumber}
                        onChange={(e) => setBadgeNumber(e.target.value)}
                        placeholder="e.g. EMS-MH-4421"
                        required
                      />
                      <Input
                        label="Emergency Service Organization"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="e.g. 108 Emergency Ambulance"
                      />
                    </div>
                  )}

                  <Input
                    label="Email Address (Optional)"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                  />
                </>
              )}

              {/* Mobile Phone Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Phone Number
                </label>
                <div className="relative flex rounded-xl border border-slate-300 focus-within:border-lifelink-600 focus-within:ring-2 focus-within:ring-lifelink-100 bg-white">
                  <div className="px-3 py-2.5 bg-slate-50 border-r border-slate-200 text-slate-700 text-xs font-bold rounded-l-xl flex items-center gap-1">
                    <span>🇮🇳 +91</span>
                  </div>
                  <input
                    type="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="98765 43210"
                    maxLength={15}
                    required
                    className="w-full px-3 py-2.5 text-xs font-semibold rounded-r-xl outline-none placeholder:text-slate-400"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  We will send a 6-digit one-time code to verify this phone
                </p>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full mt-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                    Sending Code...
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </>
                )}
              </Button>
            </form>
          ) : (
            /* STEP 2: Verify OTP Form */
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Enter Verification Code</h3>
                  <p className="text-[11px] text-slate-500">
                    Sent to <span className="font-bold text-slate-800">{mobileNumber}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep('input_details');
                    setOtpCode('');
                    setErrorMsg('');
                  }}
                  className="text-xs font-bold text-lifelink-600 hover:underline"
                >
                  Change
                </button>
              </div>

              {/* Demo Mode Helper Banner */}
              {demoOtpHint && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs space-y-1">
                  <div className="flex items-center gap-1 font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>Demo Mode Active (Presentation)</span>
                  </div>
                  <p className="text-[11px]">
                    Use demonstration code:{' '}
                    <span className="font-mono font-extrabold bg-amber-200 px-1.5 py-0.5 rounded text-amber-950">
                      {demoOtpHint}
                    </span>
                  </p>
                </div>
              )}

              {/* 6-Digit OTP Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 text-center">
                  6-Digit OTP Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="• • • • • •"
                  maxLength={6}
                  autoFocus
                  required
                  className="w-full tracking-[0.5em] text-center text-xl font-mono font-extrabold py-3 border-2 border-slate-300 rounded-xl focus:border-lifelink-600 focus:ring-2 focus:ring-lifelink-100 outline-none"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                disabled={isLoading || otpCode.length !== 6}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <span>Verify & Continue</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </>
                )}
              </Button>

              {/* Resend OTP Button & Countdown */}
              <div className="text-center pt-1">
                {resendCountdown > 0 ? (
                  <p className="text-xs text-slate-400 font-medium">
                    Resend code in <span className="font-bold text-slate-600">{resendCountdown}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1 text-xs font-bold text-lifelink-600 hover:text-lifelink-700 hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Resend verification code</span>
                  </button>
                )}
              </div>
            </form>
          )
        ) : (
          /* Password Fallback Form (Legacy / Admin) */
          <form onSubmit={handlePasswordLogin} className="space-y-3.5">
            <div className="pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Password Sign In ({role.toUpperCase()})
              </h3>
              <p className="text-[11px] text-slate-500">
                Alternative sign-in using email, phone, or registration ID
              </p>
            </div>

            <Input
              label="Identifier (Email, Phone, or ID)"
              value={passwordIdentifier}
              onChange={(e) => setPasswordIdentifier(e.target.value)}
              placeholder="e.g. phone, email, or LK ID"
              required
            />

            <Input
              label="Password"
              type="password"
              value={passwordValue}
              onChange={(e) => setPasswordValue(e.target.value)}
              placeholder="••••••••"
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full mt-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                  Signing In...
                </>
              ) : (
                <>
                  <span>Sign In with Password</span>
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </>
              )}
            </Button>
          </form>
        )}

        {/* Toggle between OTP and Password login */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => {
              setAuthMethod((prev) => (prev === 'otp' ? 'password' : 'otp'));
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="text-slate-500 hover:text-slate-800 font-semibold inline-flex items-center gap-1"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>
              {authMethod === 'otp' ? 'Sign in with Password instead' : 'Sign in with Mobile OTP'}
            </span>
          </button>
        </div>
      </Card>

      {/* Aadhaar / UIDAI Integration Notice Card */}
      <Card className="p-3.5 border border-slate-200 bg-white/80 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <Info className="w-3.5 h-3.5 text-lifelink-600" />
          <span>Aadhaar Identity Verification Architecture</span>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          {aadhaarStatus?.isConfigured
            ? 'Authorized ABDM/UIDAI gateway is active in production mode.'
            : 'Official UIDAI / ABDM Sandbox gateway is not configured in this demonstration environment. Mobile OTP authentication verifies phone ownership and does not claim UIDAI identity certification.'}
        </p>
      </Card>
    </div>
  );
};

export default Login;
