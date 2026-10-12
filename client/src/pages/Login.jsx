import React, { useState } from 'react';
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
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  Building,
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
  const { login } = useAuth();

  // Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState('login');
  const [role, setRole] = useState('patient');

  // Login form state (empty defaults for fresh user)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register form state
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Doctor-specific registration fields
  const [medicalRegNumber, setMedicalRegNumber] = useState('');
  const [stateMedicalCouncil, setStateMedicalCouncil] = useState('');

  // Paramedic-specific registration fields
  const [badgeNumber, setBadgeNumber] = useState('');
  const [organization, setOrganization] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    setErrorMsg('');
    setSuccessMsg('');
  };

  // Handle Login Submission
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      if (!identifier.trim() || !password) {
        throw new Error('Please enter both your identifier and password.');
      }

      // Live backend login
      const res = await login(role, { identifier: identifier.trim(), password });
      setIsLoading(false);

      if (role === 'doctor') {
        navigate('/doctor-dashboard');
      } else if (role === 'paramedic') {
        navigate('/paramedic-scan');
      } else {
        navigate('/patient-dashboard');
      }
    } catch (err) {
      console.warn('Login failed:', err);
      setIsLoading(false);
      setErrorMsg(err.message || 'Invalid credentials or user not found. Please verify details.');
    }
  };

  // Handle Registration Submission
  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full legal name.');
      return;
    }
    if (!mobileNumber.trim()) {
      setErrorMsg('Please enter your mobile phone number.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      let regRes;

      if (role === 'patient') {
        regRes = await authService.registerPatient({
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          email: email.trim() || undefined,
          password: regPassword,
        });
      } else if (role === 'doctor') {
        if (!medicalRegNumber.trim()) {
          throw new Error('Medical registration number is required for physician accounts.');
        }
        regRes = await authService.registerDoctor({
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          email: email.trim() || undefined,
          medicalRegistrationNumber: medicalRegNumber.trim(),
          stateMedicalCouncil: stateMedicalCouncil.trim() || 'Medical Council of India',
          password: regPassword,
        });
      } else if (role === 'paramedic') {
        regRes = await authService.registerParamedic({
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          badgeNumber: badgeNumber.trim() || undefined,
          organization: organization.trim() || undefined,
          password: regPassword,
        });
      }

      if (regRes?.success && regRes.data?.token) {
        setSuccessMsg('Account created successfully! Logging you in...');
        // Auto-login with returned credentials
        await login(role, { identifier: mobileNumber.trim(), password: regPassword });
        setIsLoading(false);

        if (role === 'doctor') {
          navigate('/doctor-dashboard');
        } else if (role === 'paramedic') {
          navigate('/paramedic-scan');
        } else {
          navigate('/patient-dashboard');
        }
      } else {
        setIsLoading(false);
        setSuccessMsg('Registration submitted! You can now sign in.');
        setAuthMode('login');
      }
    } catch (err) {
      console.warn('Registration failed:', err);
      setIsLoading(false);
      setErrorMsg(err.message || 'Failed to complete registration. Please check inputs and retry.');
    }
  };

  return (
    <div className="max-w-md mx-auto py-3 px-2 sm:px-0 space-y-5">
      {/* Brand Header */}
      <div className="text-center space-y-1.5">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 text-white flex items-center justify-center shadow-lg shadow-lifelink-600/20">
          <HeartPulse className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Life<span className="text-lifelink-600">Link</span>
        </h1>
        <p className="text-xs text-slate-500">
          {authMode === 'login'
            ? 'Sign in to access your secure emergency records'
            : 'Register a new account on the LifeLink health network'}
        </p>
      </div>

      {/* Auth Mode Toggle Tabs (Sign In vs Register) */}
      <div className="p-1 bg-slate-200/90 rounded-2xl grid grid-cols-2 gap-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            setAuthMode('login');
            setErrorMsg('');
          }}
          className={`py-2 rounded-xl transition-all ${
            authMode === 'login'
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthMode('register');
            setErrorMsg('');
          }}
          className={`py-2 rounded-xl transition-all ${
            authMode === 'register'
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Role Switcher Tabs */}
      <div className="p-1 bg-slate-100 rounded-2xl grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => handleRoleChange('patient')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
            role === 'patient'
              ? 'bg-white text-lifelink-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Patient
        </button>
        <button
          type="button"
          onClick={() => handleRoleChange('doctor')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
            role === 'doctor'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          Doctor
        </button>
        <button
          type="button"
          onClick={() => handleRoleChange('paramedic')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
            role === 'paramedic'
              ? 'bg-white text-amber-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Ambulance className="w-3.5 h-3.5" />
          Paramedic
        </button>
      </div>

      {/* Error / Success Notifications */}
      {errorMsg && (
        <Card className="p-3 border border-rose-200 bg-rose-50/90 text-rose-800 flex items-start gap-2.5 text-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </Card>
      )}

      {successMsg && (
        <Card className="p-3 border border-emerald-200 bg-emerald-50/90 text-emerald-800 flex items-start gap-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p>{successMsg}</p>
        </Card>
      )}

      {/* 1. Sign In Form */}
      {authMode === 'login' ? (
        <Card className="p-5 border border-slate-200 bg-white">
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label={
                role === 'doctor'
                  ? 'Email, Phone, or Registration ID'
                  : 'Mobile Phone, Email, or LifeLink ID'
              }
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              icon={role === 'doctor' ? Stethoscope : Phone}
              placeholder={
                role === 'doctor' ? 'doctor@hospital.com' : '+91 98765 00000'
              }
              required
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={Lock}
              placeholder="••••••••"
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={isLoading}
              icon={isLoading ? Loader2 : ArrowRight}
              iconPosition="right"
            >
              {isLoading
                ? 'Authenticating...'
                : `Sign In as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
            </Button>
          </form>

          {/* Quick Demo Fill Helper */}
          <div className="mt-5 pt-3.5 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400 font-semibold mb-2">
              Fast Demo Testing Mode
            </p>
            <button
              type="button"
              onClick={() => {
                if (role === 'doctor') {
                  setIdentifier('amit.deshmukh@lifelink.demo');
                  setPassword('Password123!');
                } else if (role === 'paramedic') {
                  setIdentifier('EMS-MH-9481');
                  setPassword('Password123!');
                } else {
                  setIdentifier('+91 98765 00112');
                  setPassword('Password123!');
                }
              }}
              className="text-xs text-lifelink-600 hover:text-lifelink-700 font-bold underline"
            >
              Fill Demo Credentials
            </button>
          </div>
        </Card>
      ) : (
        /* 2. Registration Form */
        <Card className="p-5 border border-slate-200 bg-white">
          <form onSubmit={handleRegister} className="space-y-3.5">
            <Input
              label="Full Legal Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              icon={User}
              placeholder="e.g. Full Legal Name"
              required
            />

            <Input
              label="Mobile Phone Number"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              icon={Phone}
              placeholder="+91 98765 00000"
              required
            />

            <Input
              label="Email Address (Optional)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={Mail}
              placeholder="user@example.com"
            />

            {/* Doctor-Specific Registration Fields */}
            {role === 'doctor' && (
              <>
                <Input
                  label="State Medical Registration Number"
                  value={medicalRegNumber}
                  onChange={(e) => setMedicalRegNumber(e.target.value)}
                  icon={FileText}
                  placeholder="e.g. MMC-2022-89240"
                  required
                />
                <Input
                  label="State Medical Council"
                  value={stateMedicalCouncil}
                  onChange={(e) => setStateMedicalCouncil(e.target.value)}
                  icon={Building}
                  placeholder="e.g. Maharashtra Medical Council"
                />
                <div className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800 border border-amber-200">
                  <strong>Notice:</strong> Newly registered physician accounts start with a <em>pending</em> status and cannot access patient medical records until reviewed by an administrator.
                </div>
              </>
            )}

            {/* Paramedic-Specific Registration Fields */}
            {role === 'paramedic' && (
              <>
                <Input
                  label="EMS Badge Number"
                  value={badgeNumber}
                  onChange={(e) => setBadgeNumber(e.target.value)}
                  icon={FileText}
                  placeholder="e.g. EMS-MH-9481"
                />
                <Input
                  label="Emergency Service Organization"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  icon={Building}
                  placeholder="e.g. City Emergency Response"
                />
              </>
            )}

            <Input
              label="Password (min 6 characters)"
              type="password"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              icon={Lock}
              placeholder="••••••••"
              required
            />

            <Input
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              icon={Lock}
              placeholder="••••••••"
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={isLoading}
              icon={isLoading ? Loader2 : ArrowRight}
              iconPosition="right"
              className="mt-2"
            >
              {isLoading
                ? 'Creating Account...'
                : `Register as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
            </Button>
          </form>
        </Card>
      )}

      {/* Safety & UIDAI Disclaimer */}
      <div className="p-3 bg-lifelink-50/60 rounded-2xl border border-lifelink-100/80 text-center text-[11px] text-slate-500">
        <p>
          LifeLink uses cryptographically secure tokens. No passwords or plaintext medical records are ever exposed in public QR codes.
        </p>
      </div>
    </div>
  );
};

export default Login;
