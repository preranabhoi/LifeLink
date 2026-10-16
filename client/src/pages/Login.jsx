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
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Globe,
  Settings,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { getBaseUrl } from '../services/api';

export const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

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
  const [loginIdentifier, setLoginIdentifier] = useState('');

  // Feedback & Loading
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Update role/mode when query params change
  useEffect(() => {
    const r = searchParams.get('role');
    const m = searchParams.get('mode');
    if (r && ['patient', 'doctor', 'paramedic'].includes(r)) setRole(r);
    if (m && ['login', 'register'].includes(m)) setAuthMode(m);
  }, [location.search]);

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleModeChange = (mode) => {
    setAuthMode(mode);
    setErrorMsg('');
    setSuccessMsg('');
  };

  /**
   * Handle Direct Registration Submission (No OTP)
   */
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMsg('Please enter your full legal name (at least 2 characters).');
      return;
    }
    if (!emailAddress.trim() || !emailAddress.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!mobileNumber.trim() || mobileNumber.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter a valid mobile number (at least 10 digits).');
      return;
    }
    if (!passwordValue || passwordValue.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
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
      const cleanEmail = emailAddress.trim().toLowerCase();
      let res = null;

      if (role === 'patient') {
        res = await authService.registerPatient({
          fullName: fullName.trim(),
          email: cleanEmail,
          mobileNumber: mobileNumber.trim(),
          password: passwordValue,
          dateOfBirth: dateOfBirth || undefined,
        });
      } else if (role === 'doctor') {
        res = await authService.registerDoctor({
          fullName: fullName.trim(),
          email: cleanEmail,
          mobileNumber: mobileNumber.trim(),
          password: passwordValue,
          medicalRegistrationNumber: medicalRegNumber.trim(),
          specialization,
          hospitalName: hospitalName.trim() || 'City Care Hospital',
        });
      } else if (role === 'paramedic') {
        res = await authService.registerParamedic({
          fullName: fullName.trim(),
          email: cleanEmail,
          mobileNumber: mobileNumber.trim(),
          password: passwordValue,
          badgeNumber: badgeNumber.trim(),
          paramedicOrganization: organization.trim() || 'City 108 Emergency Service',
        });
      }

      if (res?.success) {
        if (role === 'doctor') {
          setSuccessMsg(
            'Doctor account registered successfully! You can sign in using your unique Medical Licence Number and password.'
          );
          setAuthMode('login');
          setLoginIdentifier(medicalRegNumber.trim() || cleanEmail);
          setPasswordValue('');
        } else {
          setSuccessMsg(
            `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully! Sign in to enter your medical info and generate your QR.`
          );
          setAuthMode('login');
          setLoginIdentifier(cleanEmail);
          setPasswordValue('');
        }
      } else {
        throw new Error(res?.message || 'Registration failed. Please check your details.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. An account with these details may already exist.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle Direct Email & Password Login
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
        role,
      });

      if (res?.success) {
        if (redirectTarget) {
          navigate(redirectTarget);
        } else if (role === 'doctor') {
          navigate('/doctor-dashboard');
        } else if (role === 'paramedic') {
          navigate('/paramedic-scan');
        } else {
          // Patient -> Patient Information page
          navigate('/medical-info');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Invalid credentials. Please verify your email and password.');
    } finally {
      setIsLoading(false);
    }
  };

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
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-2 text-xs text-red-700">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <div className="flex-1 font-medium">{errorMsg}</div>
          </div>
          {(errorMsg.toLowerCase().includes('connect') ||
            errorMsg.toLowerCase().includes('timed out') ||
            errorMsg.toLowerCase().includes('endpoint') ||
            (typeof window !== 'undefined' &&
              window.location.hostname !== 'localhost' &&
              getBaseUrl() === '/api')) && (
            <div className="pt-2 flex items-center justify-between border-t border-red-200/60">
              <span className="text-[11px] text-red-600 font-semibold truncate max-w-[200px]">
                API: <code className="font-mono bg-red-100 px-1 py-0.5 rounded">{getBaseUrl()}</code>
              </span>
              <button
                type="button"
                onClick={() => {
                  const btn = document.getElementById('btn-backend-settings');
                  if (btn) btn.click();
                }}
                className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-[11px] transition-colors shadow-xs flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Settings className="w-3 h-3" />
                <span>Configure URL</span>
              </button>
            </div>
          )}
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

          {/* Doctor: Medical Registration / Licence Number */}
          {role === 'doctor' && (
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                Medical Licence / Registration Number (Unique)
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. MCI/123456"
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
                placeholder="At least 8 characters"
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
                className="w-full pl-9 pr-10 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-lifelink-500/20 focus:border-lifelink-600 font-medium"
                required
                minLength={8}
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
         * MAIN DIRECT LOGIN FORM
         * ===================================================================== */
        <Card className="p-5 border border-slate-200 bg-white shadow-sm">
          <form onSubmit={handlePasswordLogin} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1 block">
                {role === 'doctor'
                  ? 'Medical Licence / Registration Number or Email'
                  : 'Email Address or Mobile Number'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={
                    role === 'doctor'
                      ? 'e.g. MCI/123456 or name@hospital.com'
                      : 'e.g. name@example.com or +91 98765 43210'
                  }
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
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing In...
                  </span>
                ) : (
                  'Login'
                )}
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
        </Card>
      )}
    </div>
  );
};

export default Login;
