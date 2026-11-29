
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  KeyRound,
  Activity
} from 'lucide-react';
import API from '../services/api';
import { useAuth, getDashboardPath } from '../context/AuthContext';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { user, login, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      if (!user.emailVerified) {
        navigate('/verify-account', { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      }
    }
  }, [user, navigate]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await API.post('/auth/login', { email, password, portal: 'admin' });
      const loggedInUser = res.data?.user;

      if (!loggedInUser || loggedInUser.role !== 'admin') {
        setError(
          `Access denied: "${loggedInUser?.email || email}" has role "${loggedInUser?.role || 'user'}". Only Chief Administrator accounts can access the Admin Portal.`
        );
        return;
      }

      login(
        res.data.token,
        loggedInUser,
        res.data.donorProfile || null
      );

      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      const data = err.response?.data;

      if (
        err.response?.status === 403 &&
        data?.verificationRequired &&
        data?.token
      ) {
        login(
          data.token,
          data.user,
          null,
          data.otpExpiresAt || null
        );

        navigate('/verify-account', {
          state: {
            notice: data.message,
            cooldownRemaining: data.cooldownRemaining || 0
          },
          replace: true
        });

        return;
      }

      setError(data?.message || 'Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-offwhite flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-3xl border border-bordergrey shadow-xl overflow-hidden">

        {/* Left Authority Panel */}
        <div className="lg:col-span-2 bg-gradient-to-br from-[#242424] via-[#3A1016] to-burgundy-dark text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>

            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-white/75">
                Central Governance
              </span>

              <h1 className="font-editorial text-3xl font-bold leading-tight">
                BloodConnect Admin Portal
              </h1>

              <p className="text-xs text-white/80 leading-relaxed">
                Manage verified donors, recipients, emergency SOS dispatches,
                medical ID approvals, donation certificates, and platform
                security audit logs.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 space-y-3">
            <div className="flex items-center gap-2.5 text-xs text-white/90">
              <KeyRound className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Role-restricted Chief Admin authentication</span>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-white/90">
              <Activity className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Full donor, request &amp; verification control</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-3 p-8 sm:p-10 space-y-6">
          <div>
            <span className="text-[11px] uppercase tracking-widest font-semibold text-burgundy">
              Restricted Access
            </span>

            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-darktext mt-1">
              Administrator Sign In
            </h2>

            <p className="text-xs text-subtext mt-1">
              Sign in with your Chief Administrator credentials to open the
              Admin Portal.
            </p>
          </div>

          {user && user.role !== 'admin' && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <p>
                You are currently signed in as{' '}
                <strong>{user.name}</strong> ({user.role}).
              </p>

              <div className="flex flex-wrap gap-2">
                <Link
                  to={getDashboardPath(user.role)}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-amber-300 font-semibold"
                >
                  Go to Your Dashboard
                </Link>

                <button
                  type="button"
                  onClick={logout}
                  className="px-3.5 py-1.5 rounded-full bg-burgundy text-white font-semibold"
                >
                  Sign Out to Switch Account
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">

            {/* Admin Email */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                Admin Email Address
              </label>

              <div className="relative">
                <Mail className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy focus:ring-2 focus:ring-burgundy/10 transition"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                Password
              </label>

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
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-sm font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>
                {loading
                  ? 'Verifying Authority...'
                  : 'Enter Admin Portal'}
              </span>

              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Standard Sign In */}
          <div className="text-center text-xs text-subtext pt-1">
            Donor or Recipient?{' '}

            <Link
              to="/login"
              className="text-burgundy font-semibold hover:underline"
            >
              Use Standard Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
