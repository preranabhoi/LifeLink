import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  HeartPulse,
  User,
  Stethoscope,
  Ambulance,
  Lock,
  Phone,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';

export const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [role, setRole] = useState('patient');
  const [identifier, setIdentifier] = useState('+91 98765 43210');
  const [password, setPassword] = useState('password123');
  const [isLoading, setIsLoading] = useState(false);

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    if (selectedRole === 'patient') {
      setIdentifier('+91 98765 43210');
    } else if (selectedRole === 'doctor') {
      setIdentifier('amit.deshmukh@gmail.com');
    } else {
      setIdentifier('+91 98765 43210');
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      login(role);
      setIsLoading(false);
      if (role === 'doctor') {
        navigate('/doctor-dashboard');
      } else if (role === 'paramedic') {
        navigate('/paramedic-scan');
      } else {
        navigate('/patient-dashboard');
      }
    }, 400);
  };

  return (
    <div className="max-w-md mx-auto py-4 px-2 sm:px-0 space-y-6">
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-lifelink-700 to-lifelink-500 text-white flex items-center justify-center shadow-lg shadow-lifelink-600/20">
          <HeartPulse className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Welcome to Life<span className="text-lifelink-600">Link</span>
        </h1>
        <p className="text-xs text-slate-500">
          Sign in to access your secure emergency health records
        </p>
      </div>

      {/* Role Switcher Tabs */}
      <div className="p-1 bg-slate-200/80 rounded-2xl grid grid-cols-3 gap-1">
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

      {/* Login Card Form */}
      <Card className="p-6 border border-slate-200">
        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            label={
              role === 'doctor'
                ? 'Medical Email or Registration No.'
                : 'Mobile Number or LifeLink ID'
            }
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            icon={role === 'doctor' ? Stethoscope : Phone}
            placeholder={
              role === 'doctor' ? 'doctor@hospital.com' : '+91 98765 43210'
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
            variant={
              role === 'doctor'
                ? 'primary'
                : role === 'paramedic'
                ? 'primary'
                : 'primary'
            }
            size="md"
            fullWidth
            disabled={isLoading}
            icon={ArrowRight}
            iconPosition="right"
          >
            {isLoading ? 'Signing In...' : `Sign In as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
          </Button>
        </form>

        {/* Demo Fast-Login Pills */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">
            ⚡ 1-Click Fast Demo Login
          </p>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                handleRoleChange('patient');
                login('patient');
                navigate('/patient-dashboard');
              }}
              className="px-3 py-1.5 rounded-lg bg-lifelink-50 hover:bg-lifelink-100 text-lifelink-700 text-xs font-semibold text-left flex items-center justify-between transition-colors"
            >
              <span>Demo Patient (Vaishnavi Kale)</span>
              <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-lifelink-200">Auto-fill</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleRoleChange('doctor');
                login('doctor');
                navigate('/doctor-dashboard');
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold text-left flex items-center justify-between transition-colors"
            >
              <span>Demo Doctor (Dr. Amit Deshmukh)</span>
              <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-emerald-200">Auto-fill</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleRoleChange('paramedic');
                login('paramedic');
                navigate('/paramedic-scan');
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold text-left flex items-center justify-between transition-colors"
            >
              <span>Demo Paramedic (Rohit Patil)</span>
              <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-amber-200">Auto-fill</span>
            </button>
          </div>
        </div>
      </Card>

      {/* Navigation Link */}
      <div className="text-center text-xs text-slate-500">
        New to LifeLink?{' '}
        <Link to="/welcome" className="font-bold text-lifelink-600 hover:underline">
          Return to Portal Selection
        </Link>
      </div>
    </div>
  );
};

export default Login;
