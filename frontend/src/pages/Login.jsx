import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, Droplet, AlertCircle } from 'lucide-react';
import API from '../services/api';
import { useAuth, getDashboardPath } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetForm, setResetForm] = useState({ email: '', code: '', newPassword: '' });
  const [resetStatus, setResetStatus] = useState(null);
  const [resetLoading, setResetLoading] = useState(false);
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const intendedDestination = location.state?.from?.pathname;

  useEffect(() => {
    if (user) {
      if (user.emailVerified) {
        navigate(intendedDestination || getDashboardPath(user.role), { replace: true });
      } else {
        navigate('/verify-account', { state: { from: location.state?.from }, replace: true });
      }
    }
  }, [user, navigate, intendedDestination, location.state]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await API.post('/auth/login', { email, password, portal: 'user' });
      if (res.data?.user?.role === 'admin') {
        setError('Administrator accounts cannot sign in here. Please use the Admin Portal (/admin).');
        return;
      }
      login(res.data.token, res.data.user, res.data.donorProfile);
      const target =
        intendedDestination && intendedDestination !== '/verify-account'
          ? intendedDestination
          : getDashboardPath(res.data.user.role);
      navigate(target, { replace: true });
    } catch (err) {
      const data = err.response?.data;
      if (err.response?.status === 403 && data?.verificationRequired && data?.token) {
        // Unverified account: store limited pending-verification token and redirect to OTP page
        login(data.token, data.user, null, data.otpExpiresAt || null);
        navigate('/verify-account', {
          state: {
            from: location.state?.from,
            notice: data.message,
            cooldownRemaining: data.cooldownRemaining || 0
          },
          replace: true
        });
        return;
      }
      setError(data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetOtp = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetStatus(null);
    try {
      const res = await API.post('/auth/forgot-password', { email: resetForm.email });
      setResetStatus({ type: 'success', text: res.data?.message || 'Verification code sent to your email.' });
      setResetStep(2);
    } catch (err) {
      setResetStatus({ type: 'error', text: err.response?.data?.message || 'Unable to send reset code.' });
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmResetPassword = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetStatus(null);
    try {
      const res = await API.post('/auth/reset-password', resetForm);
      setResetStatus({ type: 'success', text: res.data?.message || 'Password updated. You can sign in now.' });
      setTimeout(() => {
        setShowResetModal(false);
        setResetStep(1);
        setResetForm({ email: '', code: '', newPassword: '' });
        setResetStatus(null);
      }, 1500);
    } catch (err) {
      setResetStatus({ type: 'error', text: err.response?.data?.message || 'Failed to reset password.' });
    } finally {
      setResetLoading(false);
    }
  };


  return (
    <div className="min-h-[calc(100vh-5rem)] bg-offwhite flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-3xl border border-bordergrey shadow-xl overflow-hidden">
        {/* Left Brand Panel */}
        <div className="lg:col-span-2 bg-gradient-to-br from-burgundy via-burgundy-dark to-[#570D16] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
              <Droplet className="w-6 h-6 fill-white text-white" />
            </div>
            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-white/75">
                Secure Healthcare Portal
              </span>
              <h1 className="font-editorial text-3xl font-bold leading-tight">
                Welcome back to BloodConnect.
              </h1>
              <p className="text-xs text-white/80 leading-relaxed">
                Access your donor eligibility timeline, real-time SOS triage alerts, recipient match pipelines, or administrator governance suite.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 space-y-3">
            <div className="flex items-center gap-2.5 text-xs text-white/90">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Mandatory 6-digit Email OTP verification</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-white/90">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Role-isolated clinical dashboards</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-3 p-8 sm:p-10 space-y-6">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-darktext">Sign In</h2>
            <p className="text-xs text-subtext mt-1">
              Enter your registered email and password to continue.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy focus:ring-2 focus:ring-burgundy/10 transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-darktext">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetForm((prev) => ({ ...prev, email: email || prev.email }));
                    setResetStep(1);
                    setResetStatus(null);
                    setShowResetModal(true);
                  }}
                  className="text-xs font-semibold text-burgundy hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy focus:ring-2 focus:ring-burgundy/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-subtext hover:text-darktext"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-sm font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>


          <div className="text-center text-xs text-subtext pt-1 space-y-1.5">
            <div>
              New to BloodConnect?{' '}
              <Link to="/register" className="text-burgundy font-semibold hover:underline">
                Create an account
              </Link>
            </div>
            <div>
              System Administrator?{' '}
              <Link to="/admin" className="text-darktext font-semibold hover:text-burgundy underline">
                Open Admin Portal
              </Link>
            </div>
          </div>
        </div>
      </div>

      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-4">
            <div className="flex items-center justify-between border-b border-bordergrey pb-3">
              <h3 className="font-editorial text-xl font-bold text-darktext">Reset Password</h3>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="text-xl text-subtext hover:text-darktext leading-none"
                aria-label="Close reset password modal"
              >
                &times;
              </button>
            </div>

            {resetStatus && (
              <div
                className={`p-3 rounded-xl text-xs border ${
                  resetStatus.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {resetStatus.text}
              </div>
            )}

            {resetStep === 1 ? (
              <form onSubmit={handleRequestResetOtp} className="space-y-4">
                <p className="text-xs text-subtext">
                  Enter your registered email address to receive a 6-digit password reset OTP.
                </p>
                <input
                  type="email"
                  required
                  value={resetForm.email}
                  onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey focus:outline-none focus:border-burgundy"
                />
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition disabled:opacity-60"
                >
                  {resetLoading ? 'Sending OTP...' : 'Send Reset OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmResetPassword} className="space-y-3">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={resetForm.code}
                  onChange={(e) => setResetForm({ ...resetForm, code: e.target.value })}
                  placeholder="6-digit Email OTP"
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey focus:outline-none focus:border-burgundy"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={resetForm.newPassword}
                  onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
                  placeholder="New password (min. 8 characters)"
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey focus:outline-none focus:border-burgundy"
                />
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition disabled:opacity-60"
                >
                  {resetLoading ? 'Updating Password...' : 'Reset Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
