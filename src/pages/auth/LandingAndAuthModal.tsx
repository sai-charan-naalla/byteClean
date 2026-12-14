import React, { useState } from 'react';
import {
  Building2,
  ShieldCheck,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  LogIn,
  UserPlus,
  CheckCircle2,
  Truck,
  FileCheck2,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Zap,
  Users,
  Briefcase,
  ChevronRight,
  Shield,
  Layers,
  X,
} from 'lucide-react';
import { loginUser, registerUser, resetPassword, getRegisteredUserRole } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { DEFAULT_WARDS } from '../../services/staffService';
import ByteCleanLogo, { ByteCleanMark } from '../../components/ByteCleanLogo';

interface LandingAndAuthModalProps {
  currentView?: 'landing' | 'login' | 'signup' | 'forgot';
  onViewChange?: (view: 'landing' | 'login' | 'signup' | 'forgot') => void;
  initialView?: 'landing' | 'login' | 'signup' | 'forgot';
  onSuccess: () => void;
}

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

export const LandingAndAuthModal: React.FC<LandingAndAuthModalProps> = ({
  currentView,
  onViewChange,
  initialView = 'landing',
  onSuccess,
}) => {
  const { loginGoogle, loginDemo, loginWithEmail, registerWithEmail } = useAuth();
  const [internalView, setInternalView] = useState<'landing' | 'login' | 'signup' | 'forgot'>(currentView || initialView);

  const view = currentView !== undefined ? currentView : internalView;
  const setView = (newView: 'landing' | 'login' | 'signup' | 'forgot') => {
    setInternalView(newView);
    if (onViewChange) {
      onViewChange(newView);
    }
  };

  // User Role Selection (Citizen, Staff, Admin)
  const [selectedRole, setSelectedRole] = useState<UserRole>('citizen');

  // Sign In fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign up fields
  const [name, setName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [address, setAddress] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  // Staff & Admin specific metadata fields
  const [department, setDepartment] = useState('Solid Waste Management');
  const [designation, setDesignation] = useState('Field Sanitary Inspector');
  const [selectedWard, setSelectedWard] = useState(DEFAULT_WARDS[0]?.name || 'Ward 1 - Central Market');

  // Forgot password
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Async indicators
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isOperationNotAllowed, setIsOperationNotAllowed] = useState(false);

  // Google Account Chooser State
  const [showGooglePicker, setShowGooglePicker] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');

  // Role details helper
  const getRoleMeta = (r: UserRole) => {
    switch (r) {
      case 'admin':
        return {
          title: 'Municipal Administrator',
          short: 'Admin',
          badge: 'Executive Oversight',
          color: 'purple',
          bgActive: 'bg-purple-700 text-white shadow-sm ring-2 ring-purple-600/30',
          badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
          icon: Building2,
          desc: 'Manage ward assignments, staff members, citizen accounts, and SLA performance.',
        };
      case 'staff':
        return {
          title: 'Municipal Staff',
          short: 'Staff',
          badge: 'Sanitary Field Operations',
          color: 'blue',
          bgActive: 'bg-blue-700 text-white shadow-sm ring-2 ring-blue-600/30',
          badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: Truck,
          desc: 'Inspect reported garbage dumps, update cleanup progress, and upload photo evidence.',
        };
      default:
        return {
          title: 'Citizen',
          short: 'Citizen',
          badge: 'City Resident',
          color: 'emerald',
          bgActive: 'bg-emerald-700 text-white shadow-sm ring-2 ring-emerald-600/30',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: Users,
          desc: 'Report sanitation & garbage issues, track resolution live, and rate cleanup quality.',
        };
    }
  };

  const currentRoleMeta = getRoleMeta(selectedRole);

  // Instant demo login handler
  const handleInstantDemo = (type: UserRole) => {
    loginDemo(type, type === 'staff' ? selectedWard : undefined);
    onSuccess();
  };

  const handleGoogleAuth = async (explicitEmail?: string, explicitName?: string) => {
    setLoading(true);
    setErrorMessage(null);
    setIsOperationNotAllowed(false);
    try {
      const explicitUser = explicitEmail
        ? { email: explicitEmail, name: explicitName || 'Google User' }
        : undefined;
      await loginGoogle(
        selectedRole,
        selectedRole === 'staff' ? selectedWard : undefined,
        explicitUser
      );
      setShowGooglePicker(false);
      onSuccess();
    } catch (err: any) {
      console.warn('Google auth notice:', err);
      setErrorMessage(err.message || 'Google sign-in could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsOperationNotAllowed(false);

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setErrorMessage('Please provide both email and password.');
      return;
    }

    setLoading(true);
    try {
      await loginWithEmail(
        loginEmail,
        loginPassword,
        selectedRole,
        selectedRole === 'staff' ? selectedWard : undefined
      );
      onSuccess();
    } catch (err: any) {
      const msg = err.message || '';
      console.warn('Login error:', msg);
      if (msg.includes('OPERATION_NOT_ALLOWED') || msg.includes('auth/operation-not-allowed')) {
        setIsOperationNotAllowed(true);
        setErrorMessage(
          'Firebase Authentication: Email/Password sign-in is disabled in your Firebase console project. Google Sign-In is configured by default.'
        );
      } else {
        setErrorMessage(msg || 'Failed to authenticate. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsOperationNotAllowed(false);

    if (!name.trim()) {
      setErrorMessage('Full name is required.');
      return;
    }
    if (!signupEmail.trim() || !signupEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMessage('Please enter a valid phone number.');
      return;
    }
    if (signupPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await registerWithEmail({
        name,
        email: signupEmail,
        phone,
        password: signupPassword,
        address: address.trim() || (selectedRole === 'citizen' ? selectedWard : `${selectedWard} Office`),
        role: selectedRole,
        department: selectedRole === 'staff' || selectedRole === 'admin' ? department : undefined,
        designation: selectedRole === 'staff' || selectedRole === 'admin' ? designation : undefined,
        ward: selectedRole === 'staff' ? selectedWard : undefined,
      });
      setSuccessMessage(`Registration successful as ${currentRoleMeta.title}! Directing to your dashboard...`);
      onSuccess();
    } catch (err: any) {
      const msg = err.message || '';
      console.warn('Signup error:', msg);
      if (msg.includes('OPERATION_NOT_ALLOWED') || msg.includes('auth/operation-not-allowed')) {
        setIsOperationNotAllowed(true);
        setErrorMessage(
          'Firebase Authentication: Email/Password sign-in is disabled in your Firebase project. Google Sign-In is enabled by default.'
        );
      } else {
        setErrorMessage(msg || 'Registration failed. Please verify your details.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!forgotEmail || !forgotEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(forgotEmail);
      setResetSent(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not send reset link.');
    } finally {
      setLoading(false);
    }
  };

  // Reusable Role Selector UI Component
  const renderRoleSelector = () => (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-emerald-700" />
          <span>Select Your Role:</span>
        </label>
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${currentRoleMeta.badgeClass}`}>
          {currentRoleMeta.badge}
        </span>
      </div>

      <p className="text-[11px] text-gray-500 mb-2">
        A user can only log in under their designated role.
      </p>

      <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-2xl border border-gray-200">
        <button
          id="role-select-citizen"
          type="button"
          onClick={() => setSelectedRole('citizen')}
          className={`py-2 px-2.5 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all ${
            selectedRole === 'citizen'
              ? 'bg-emerald-700 text-white shadow-xs ring-2 ring-emerald-600/30'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Citizen</span>
        </button>

        <button
          id="role-select-staff"
          type="button"
          onClick={() => setSelectedRole('staff')}
          className={`py-2 px-2.5 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all ${
            selectedRole === 'staff'
              ? 'bg-blue-700 text-white shadow-xs ring-2 ring-blue-600/30'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Staff</span>
        </button>

        <button
          id="role-select-admin"
          type="button"
          onClick={() => setSelectedRole('admin')}
          className={`py-2 px-2.5 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all ${
            selectedRole === 'admin'
              ? 'bg-purple-700 text-white shadow-xs ring-2 ring-purple-600/30'
              : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200/80'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Admin</span>
        </button>
      </div>

      {/* Staff Area / Ward Chooser Option */}
      {selectedRole === 'staff' && (
        <div className="mt-2.5 p-3 bg-blue-50/90 rounded-xl border border-blue-200 animate-in fade-in">
          <label
            htmlFor="role-staff-ward-select"
            className="block text-xs font-bold text-blue-900 mb-1 flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5 text-blue-700" />
            <span>Choose Your Operational Area (Ward):</span>
          </label>
          <select
            id="role-staff-ward-select"
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            className="w-full text-xs font-bold text-gray-900 bg-white border border-blue-300 rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-600 focus:outline-none shadow-xs"
          >
            {DEFAULT_WARDS.map((w) => (
              <option key={w.id} value={w.name}>
                {w.name} ({w.zone} Zone) - {w.description}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-blue-700 mt-1.5 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>All grievances in this area will be mapped directly to your roster.</span>
          </p>
        </div>
      )}

      <p className="text-[11px] text-gray-500 mt-2 px-1 leading-snug">
        {currentRoleMeta.desc}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased">
      {/* Public Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div
            onClick={() => setView('landing')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <ByteCleanLogo variant="horizontal" size="sm" showTagline={true} />
          </div>

          {/* Quick Access Role Links */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              id="nav-btn-signin"
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setView('login');
              }}
              className="px-3 py-1.5 text-xs font-semibold text-gray-700 hover:text-emerald-800 hover:bg-gray-100 rounded-lg transition"
            >
              Sign In
            </button>
            <button
              id="nav-btn-signup"
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setView('signup');
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs transition"
            >
              Register Account
            </button>
          </div>
        </div>
      </nav>

      {/* Main Container: Landing View vs Auth Modal */}
      {view === 'landing' ? (
        <div className="flex-1 flex flex-col">
          {/* Hero Section */}
          <section className="bg-gradient-to-b from-emerald-900 via-emerald-800 to-emerald-900 text-white py-16 sm:py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <div className="max-w-4xl mx-auto text-center relative z-10 flex flex-col items-center">
              <div className="mb-6 inline-flex px-5 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl">
                <ByteCleanLogo variant="horizontal" theme="light" size="lg" showTagline={true} />
              </div>

              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-700/80 text-emerald-100 border border-emerald-600 mb-6 backdrop-blur">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                Municipal Corporation Sanitation & Complaint Governance
              </span>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                Making Our Cities Cleaner,{' '}
                <span className="text-emerald-300">Together.</span>
              </h1>

              <p className="mt-4 sm:mt-6 text-base sm:text-lg text-emerald-100/90 max-w-2xl mx-auto leading-relaxed">
                Report garbage dumps, track remediation with GPS-tagged photographic evidence, and streamline sanitation operations across all municipal wards.
              </p>

              {/* Primary Call-to-actions */}
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <button
                  id="hero-btn-citizen-register"
                  type="button"
                  onClick={() => {
                    setSelectedRole('citizen');
                    setView('signup');
                  }}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-emerald-400 text-emerald-950 font-bold text-sm hover:bg-emerald-300 shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Report an Issue (Citizen)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  id="hero-btn-staff-portal"
                  type="button"
                  onClick={() => {
                    setSelectedRole('staff');
                    setView('login');
                  }}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Truck className="w-4 h-4" />
                  <span>Staff Field Portal</span>
                </button>

                <button
                  id="hero-btn-admin-portal"
                  type="button"
                  onClick={() => {
                    setSelectedRole('admin');
                    setView('login');
                  }}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Admin Console</span>
                </button>
              </div>

              {/* Instant 1-Click Demo Portals Strip */}
              <div className="mt-10 p-3.5 bg-emerald-950/70 rounded-2xl border border-emerald-700/60 max-w-2xl mx-auto backdrop-blur">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-emerald-200">
                    <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="font-bold text-emerald-300">Instant Demo Evaluation:</span>
                    <span>No passwords required</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleInstantDemo('citizen')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-bold transition"
                    >
                      Citizen View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInstantDemo('staff')}
                      className="px-2.5 py-1 rounded-lg bg-blue-600/80 hover:bg-blue-500 text-white text-[11px] font-bold transition"
                    >
                      Staff View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInstantDemo('admin')}
                      className="px-2.5 py-1 rounded-lg bg-purple-600/80 hover:bg-purple-500 text-white text-[11px] font-bold transition"
                    >
                      Admin View
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Three Portals & Role Selection Section */}
          <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Choose Your Role Portal
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mt-3">
                Tailored Access for Every Stakeholder
              </h2>
              <p className="text-sm text-gray-600 mt-2">
                Sign in or create an account under your specific municipal role to begin.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Citizen Portal Card */}
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
                    <Users className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-gray-900">People / Citizens</h3>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Public
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed mt-2">
                    Pinpoint garbage dumps on Google Maps, upload photographic evidence, track cleanup in real-time, and rate service quality.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('citizen');
                      setView('signup');
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition text-center shadow-xs"
                  >
                    Register as Citizen
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('citizen');
                      setView('login');
                    }}
                    className="py-2 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition text-center"
                  >
                    Sign In
                  </button>
                </div>
              </div>

              {/* Staff Portal Card */}
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center mb-4">
                    <Truck className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-gray-900">Municipal Staff</h3>
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                      Field Crew
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed mt-2">
                    Sanitary inspectors & sanitation workers view assigned complaints per ward, navigate to coordinates, and upload resolution proof.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('staff');
                      setView('signup');
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition text-center shadow-xs"
                  >
                    Register as Staff
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('staff');
                      setView('login');
                    }}
                    className="py-2 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition text-center"
                  >
                    Sign In
                  </button>
                </div>
              </div>

              {/* Admin Portal Card */}
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs hover:border-purple-300 hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center mb-4">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-gray-900">Municipal Admin</h3>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                      Executive
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed mt-2">
                    City-wide command center with grievance heatmaps, automatic staff assignment, ward boundary analytics, and SLA compliance tracking.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('admin');
                      setView('signup');
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs transition text-center shadow-xs"
                  >
                    Register as Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('admin');
                      setView('login');
                    }}
                    className="py-2 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition text-center"
                  >
                    Sign In
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* How It Works Section */}
          <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full border-t border-gray-200">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                Transparent Resolution Lifecycle
              </h2>
              <p className="text-xs text-gray-600 mt-1">
                From initial citizen report to on-ground verification and resolution.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs text-center">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto mb-3">
                  <MapPin className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Step 1</span>
                <h4 className="text-sm font-bold text-gray-900 mt-1">Citizen Logs Issue</h4>
                <p className="text-xs text-gray-500 mt-1">GPS coordinates & photo proof uploaded instantly.</p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs text-center">
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center mx-auto mb-3">
                  <Building2 className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Step 2</span>
                <h4 className="text-sm font-bold text-gray-900 mt-1">Ward Assignment</h4>
                <p className="text-xs text-gray-500 mt-1">Dispatched to responsible Ward Sanitary Inspector.</p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs text-center">
                <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-3">
                  <Truck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Step 3</span>
                <h4 className="text-sm font-bold text-gray-900 mt-1">Field Remediation</h4>
                <p className="text-xs text-gray-500 mt-1">Sanitation crew executes garbage clearance.</p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs text-center">
                <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center mx-auto mb-3">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider">Step 4</span>
                <h4 className="text-sm font-bold text-gray-900 mt-1">Verified Resolution</h4>
                <p className="text-xs text-gray-500 mt-1">After-cleanup photo evidence logged & closed.</p>
              </div>
            </div>
          </section>

          {/* Public Footer */}
          <footer className="mt-auto bg-gray-900 text-gray-400 py-8 px-4 text-center text-xs border-t border-gray-800">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
              <ByteCleanLogo variant="horizontal" theme="light" size="xs" showTagline={false} />
              <p>ByteClean Municipal Garbage &amp; Sanitation Grievance System</p>
              <p>© {new Date().getFullYear()} ByteClean Municipal Platform</p>
            </div>
          </footer>
        </div>
      ) : (
        /* Authentication Views (Sign In, Sign Up, Forgot Password) */
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6 my-auto">
          <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-xl p-6 sm:p-8">
            {/* SIGN IN VIEW */}
            {view === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="flex items-center justify-between pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setIsOperationNotAllowed(false);
                      setView('landing');
                    }}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-800 transition flex items-center gap-1.5"
                  >
                    <span>←</span>
                    <span>Back to Portal Home</span>
                  </button>
                </div>
                <div className="text-center mb-3">
                  <div className="flex justify-center mb-2">
                    <ByteCleanMark sizeClassName="w-14 h-14" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">Sign In to ByteClean</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Report. Track. Resolve. — Municipal Portal
                  </p>
                </div>

                {/* Interactive Role Selector for Sign In */}
                {renderRoleSelector()}

                {/* Google Sign-In with Role Parameter */}
                <div className="space-y-1.5">
                  <button
                    id="btn-login-google"
                    type="button"
                    onClick={() => handleGoogleAuth()}
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 rounded-xl font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2.5 shadow-xs hover:border-gray-400"
                  >
                    <GoogleIcon />
                    <span>Sign In with Google as {currentRoleMeta.title}</span>
                  </button>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowGooglePicker(true)}
                      className="text-[11px] text-emerald-700 hover:text-emerald-800 font-medium hover:underline"
                    >
                      Choose or switch Google account...
                    </button>
                  </div>
                </div>

                <div className="relative my-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-[11px]">
                    <span className="bg-white px-3 text-gray-400 font-medium">Or enter credentials</span>
                  </div>
                </div>

                {isOperationNotAllowed && (
                  <div className="p-3.5 bg-amber-50/90 border border-amber-300 rounded-xl text-xs space-y-2 text-left">
                    <div className="flex items-start gap-2 font-semibold text-amber-900">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>Firebase Notice: Email/Password is disabled in Firebase Console</span>
                    </div>
                    <p className="text-amber-800 text-[11px]">
                      Use Google Sign-In or test immediately using the Instant Role buttons below.
                    </p>
                    <div className="pt-1 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleGoogleAuth()}
                        className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg font-semibold text-xs hover:bg-emerald-800 flex items-center gap-1.5"
                      >
                        <GoogleIcon /> Sign In with Google
                      </button>
                    </div>
                  </div>
                )}

                {errorMessage && !isOperationNotAllowed && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex flex-col gap-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span className="font-medium leading-relaxed">{errorMessage}</span>
                    </div>
                    {errorMessage.includes('Role mismatch') && (
                      <div className="pt-1.5 border-t border-rose-200/60 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-rose-600 font-semibold">
                          Single role enforcement:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (errorMessage.includes('ADMIN')) setSelectedRole('admin');
                            else if (errorMessage.includes('STAFF')) setSelectedRole('staff');
                            else if (errorMessage.includes('CITIZEN')) setSelectedRole('citizen');
                            setErrorMessage(null);
                          }}
                          className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold transition shadow-xs whitespace-nowrap"
                        >
                          Switch to designated role tab
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="input-login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onBlur={async () => {
                      if (!loginEmail.trim() || !loginEmail.includes('@')) return;
                      try {
                        const registeredRole = await getRegisteredUserRole(loginEmail);
                        if (registeredRole && registeredRole !== selectedRole) {
                          setSelectedRole(registeredRole);
                          setErrorMessage(null);
                        }
                      } catch {}
                    }}
                    placeholder={selectedRole === 'admin' ? 'admin@example.com' : selectedRole === 'staff' ? 'staff@example.com' : 'citizen@example.com'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-gray-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setIsOperationNotAllowed(false);
                        setView('forgot');
                      }}
                      className="text-xs text-emerald-700 hover:underline font-medium"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="input-login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  id="btn-submit-login"
                  type="submit"
                  disabled={loading}
                  className={`w-full py-2.5 px-4 text-white rounded-xl font-semibold text-sm transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-xs ${
                    selectedRole === 'admin'
                      ? 'bg-purple-700 hover:bg-purple-800'
                      : selectedRole === 'staff'
                      ? 'bg-blue-700 hover:bg-blue-800'
                      : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                  <span>{loading ? 'Authenticating...' : `Sign In as ${currentRoleMeta.title}`}</span>
                </button>

                {/* Instant 1-Click Role Exploration */}
                <div className="pt-3 border-t border-gray-100 text-center">
                  <div className="flex items-center justify-center gap-1.5 mb-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">
                      Instant 1-Click Role Evaluation
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      id="btn-quick-admin"
                      type="button"
                      onClick={() => handleInstantDemo('admin')}
                      className="py-1.5 px-2 text-xs font-bold rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition"
                    >
                      Admin Demo
                    </button>
                    <button
                      id="btn-quick-staff"
                      type="button"
                      onClick={() => handleInstantDemo('staff')}
                      className="py-1.5 px-2 text-xs font-bold rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition"
                    >
                      Staff Demo
                    </button>
                    <button
                      id="btn-quick-citizen"
                      type="button"
                      onClick={() => handleInstantDemo('citizen')}
                      className="py-1.5 px-2 text-xs font-bold rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
                    >
                      Citizen Demo
                    </button>
                  </div>
                </div>

                <div className="pt-2 text-center text-xs text-gray-600">
                  Need a new account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setIsOperationNotAllowed(false);
                      setView('signup');
                    }}
                    className="text-emerald-700 font-bold hover:underline"
                  >
                    Register as {currentRoleMeta.title}
                  </button>
                </div>
              </form>
            )}

            {/* SIGN UP VIEW WITH ROLE CHOICE */}
            {view === 'signup' && (
              <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                <div className="flex items-center justify-between pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setIsOperationNotAllowed(false);
                      setView('landing');
                    }}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-800 transition flex items-center gap-1.5"
                  >
                    <span>←</span>
                    <span>Back to Portal Home</span>
                  </button>
                </div>
                <div className="text-center mb-2">
                  <div className="flex justify-center mb-2">
                    <ByteCleanMark sizeClassName="w-14 h-14" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {currentRoleMeta.title} Registration
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Create your official account on ByteClean
                  </p>
                </div>

                {/* Role Selector in Signup */}
                {renderRoleSelector()}

                {/* Google Quick Registration */}
                <div className="space-y-1.5">
                  <button
                    id="btn-signup-google"
                    type="button"
                    onClick={() => handleGoogleAuth()}
                    disabled={loading}
                    className="w-full py-2 px-4 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 rounded-xl font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2.5 shadow-xs hover:border-gray-400"
                  >
                    <GoogleIcon />
                    <span>Register with Google as {currentRoleMeta.title}</span>
                  </button>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowGooglePicker(true)}
                      className="text-[11px] text-emerald-700 hover:text-emerald-800 font-medium hover:underline"
                    >
                      Choose or switch Google account...
                    </button>
                  </div>
                </div>

                <div className="relative my-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-[11px]">
                    <span className="bg-white px-3 text-gray-400 font-medium">Or fill details manually</span>
                  </div>
                </div>

                {isOperationNotAllowed && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-1 text-left">
                    <div className="flex items-center gap-2 font-semibold">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Email password provider disabled</span>
                    </div>
                    <p className="text-[11px] text-amber-800">
                      Use the <strong>"Register with Google as {currentRoleMeta.title}"</strong> button above.
                    </p>
                  </div>
                )}

                {errorMessage && !isOperationNotAllowed && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex flex-col gap-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span className="font-medium leading-relaxed">{errorMessage}</span>
                    </div>
                    {errorMessage.includes('already registered with the role') && (
                      <div className="pt-1.5 border-t border-rose-200/60 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-rose-600 font-semibold">
                          Single role enforcement:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (errorMessage.includes('ADMIN')) setSelectedRole('admin');
                            else if (errorMessage.includes('STAFF')) setSelectedRole('staff');
                            else if (errorMessage.includes('CITIZEN')) setSelectedRole('citizen');
                            setLoginEmail(signupEmail);
                            setErrorMessage(null);
                            setView('login');
                          }}
                          className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold transition shadow-xs whitespace-nowrap"
                        >
                          Sign In under registered role
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {successMessage && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {/* Common Field: Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {selectedRole === 'admin' ? 'Officer Full Name' : selectedRole === 'staff' ? 'Staff Full Name' : 'Citizen Full Name'}
                  </label>
                  <input
                    id="input-signup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={selectedRole === 'admin' ? 'e.g. Dr. Ramesh Rao' : selectedRole === 'staff' ? 'e.g. Ravi Kumar' : 'e.g. Sai Charan'}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>

                {/* Email & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
                    <input
                      id="input-signup-email"
                      type="email"
                      required
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Phone</label>
                    <input
                      id="input-signup-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 00000"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Role-Specific Fields */}
                {selectedRole === 'citizen' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Residential Address / Ward
                    </label>
                    <input
                      id="input-signup-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House No, Street, Ward / Neighborhood"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                )}

                {selectedRole === 'staff' && (
                  <div className="space-y-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-blue-900 mb-1">
                          Department
                        </label>
                        <select
                          id="select-staff-dept"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-blue-200 text-xs bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                        >
                          <option value="Solid Waste Management">Solid Waste Management</option>
                          <option value="Sanitation & Public Health">Sanitation & Public Health</option>
                          <option value="Drainage & Sewerage Cleaning">Drainage & Sewerage</option>
                          <option value="Ward Field Inspection">Ward Field Inspection</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-blue-900 mb-1">
                          Designation
                        </label>
                        <select
                          id="select-staff-designation"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-blue-200 text-xs bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                        >
                          <option value="Senior Sanitary Inspector">Senior Sanitary Inspector</option>
                          <option value="Field Sanitation Officer">Field Sanitation Officer</option>
                          <option value="Ward Sanitation Supervisor">Ward Sanitation Supervisor</option>
                          <option value="Garbage Collection Lead">Garbage Collection Lead</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-blue-900 mb-1">
                        Assigned Ward
                      </label>
                      <select
                        id="select-staff-ward"
                        value={selectedWard}
                        onChange={(e) => setSelectedWard(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-blue-200 text-xs bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      >
                        {DEFAULT_WARDS.map((w) => (
                          <option key={w.id} value={w.name}>
                            {w.name} ({w.zone} Zone)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {selectedRole === 'admin' && (
                  <div className="space-y-3 p-3 bg-purple-50/50 rounded-xl border border-purple-100">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-purple-900 mb-1">
                          Administrative Office
                        </label>
                        <input
                          id="input-admin-office"
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          placeholder="Municipal Commissioner Office"
                          className="w-full px-3 py-2 rounded-xl border border-purple-200 text-xs bg-white focus:ring-2 focus:ring-purple-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-purple-900 mb-1">
                          Designation
                        </label>
                        <input
                          id="input-admin-designation"
                          type="text"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="Chief Sanitary Officer"
                          className="w-full px-3 py-2 rounded-xl border border-purple-200 text-xs bg-white focus:ring-2 focus:ring-purple-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Password & Confirm */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
                    <input
                      id="input-signup-password"
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm Password</label>
                    <input
                      id="input-signup-confirm"
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                {selectedRole === 'admin' && (
                  <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-purple-950">
                      <Shield className="w-3.5 h-3.5 text-purple-700" />
                      <span>Municipal Authorization Required</span>
                    </div>
                    <p className="text-[11px] text-purple-800 leading-relaxed">
                      New administrator registrations are placed in a <strong>pending verification</strong> state until reviewed and approved by an existing municipal administrator.
                    </p>
                  </div>
                )}

                <button
                  id="btn-submit-signup"
                  type="submit"
                  disabled={loading}
                  className={`w-full py-2.5 px-4 text-white rounded-xl font-semibold text-sm transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-xs ${
                    selectedRole === 'admin'
                      ? 'bg-purple-700 hover:bg-purple-800'
                      : selectedRole === 'staff'
                      ? 'bg-blue-700 hover:bg-blue-800'
                      : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  <span>
                    {loading
                      ? 'Submitting Registration...'
                      : selectedRole === 'admin'
                      ? 'Submit Admin Registration for Approval'
                      : `Create ${currentRoleMeta.title} Account`}
                  </span>
                </button>

                <div className="pt-2 text-center text-xs text-gray-600">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setIsOperationNotAllowed(false);
                      setView('login');
                    }}
                    className="text-emerald-700 font-bold hover:underline"
                  >
                    Sign In as {currentRoleMeta.title}
                  </button>
                </div>
              </form>
            )}

            {/* FORGOT PASSWORD VIEW */}
            {view === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="text-center mb-4">
                  <h2 className="text-xl font-bold text-gray-900">Reset Password</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Enter your email to receive a password reset link
                  </p>
                </div>

                {resetSent ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <p className="font-semibold">Reset instructions sent!</p>
                    <p className="text-emerald-700">
                      Please check your inbox at <span className="font-bold">{forgotEmail}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setView('login')}
                      className="mt-2 px-4 py-2 bg-emerald-700 text-white rounded-xl font-semibold text-xs hover:bg-emerald-800"
                    >
                      Back to Sign In
                    </button>
                  </div>
                ) : (
                  <>
                    {errorMessage && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Registered Email
                      </label>
                      <input
                        id="input-forgot-email"
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="your-email@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                      />
                    </div>

                    <button
                      id="btn-submit-forgot"
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-emerald-700 text-white rounded-xl font-semibold text-sm hover:bg-emerald-800 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      <span>{loading ? 'Sending link...' : 'Send Reset Link'}</span>
                    </button>

                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => setView('login')}
                        className="text-xs text-gray-600 hover:text-emerald-700 font-semibold"
                      >
                        ← Back to Sign In
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      )}

      {/* Google Account Selector Dialog */}
      {showGooglePicker && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 relative">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <GoogleIcon />
                <h3 className="text-base font-bold text-gray-900">Sign in with Google</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGooglePicker(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-500 mt-3 mb-4">
              Choose an account to continue to <span className="font-semibold text-emerald-800">ByteClean</span> as{' '}
              <span className="font-semibold text-gray-800">{currentRoleMeta.title}</span>:
            </p>

            {/* Quick Account Options */}
            <div className="space-y-2 mb-4">
              <button
                type="button"
                onClick={() => handleGoogleAuth('saicharannaalla2007@gmail.com', 'Sai Charan Naalla')}
                disabled={loading}
                className="w-full p-3 rounded-xl border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-left transition flex items-center gap-3 group"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0 shadow-xs">
                  S
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-gray-900 group-hover:text-emerald-800">
                    Sai Charan Naalla
                  </div>
                  <div className="text-[11px] text-gray-500 truncate">
                    saicharannaalla2007@gmail.com
                  </div>
                  <div className="text-[10px] font-semibold text-emerald-600 mt-0.5">
                    Super Administrator • Municipal Chief
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleGoogleAuth('citizen.user@gmail.com', 'Citizen Grievance User')}
                disabled={loading}
                className="w-full p-3 rounded-xl border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-left transition flex items-center gap-3 group"
              >
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 shadow-xs">
                  C
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-gray-900 group-hover:text-emerald-800">
                    Citizen Resident
                  </div>
                  <div className="text-[11px] text-gray-500 truncate">
                    citizen.user@gmail.com
                  </div>
                  <div className="text-[10px] font-semibold text-blue-600 mt-0.5">
                    Public Citizen Account
                  </div>
                </div>
              </button>
            </div>

            {/* Custom Google Account Entry */}
            <div className="border-t border-gray-100 pt-3">
              <div className="text-xs font-semibold text-gray-700 mb-2">Or enter another Google / Gmail account:</div>
              <div className="space-y-2">
                <input
                  type="email"
                  placeholder="your.account@gmail.com"
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Your Full Name (optional)"
                  value={customGoogleName}
                  onChange={(e) => setCustomGoogleName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!customGoogleEmail.trim() || loading}
                  onClick={() => handleGoogleAuth(customGoogleEmail.trim(), customGoogleName.trim() || 'Google User')}
                  className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Continue with this Account</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
