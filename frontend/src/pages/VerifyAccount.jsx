import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  MailCheck,
  ShieldCheck,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Phone,
  LayoutDashboard,
  Trash2,
  X
} from 'lucide-react';
import API from '../services/api';
import { useAuth, getDashboardPath } from '../context/AuthContext';

const OTP_LENGTH = 6;

export default function VerifyAccount() {
  const { user, login, logout, updateUser, otpExpiresAt, setOtpExpiresAt } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const inputRefs = useRef([]);

  const [phone, setPhone] = useState(user?.phone || '');
  const [message, setMessage] = useState(location.state?.notice || '');
  const [error, setError] = useState(location.state?.emailDeliveryError || '');
  const [loading, setLoading] = useState('');
  const [resendCooldown, setResendCooldown] = useState(location.state?.cooldownRemaining || 0);
  const [expirySeconds, setExpirySeconds] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const intendedFrom = location.state?.from?.pathname;

  useEffect(() => {
    if (user?.phone !== undefined) {
      setPhone(user.phone || '');
    }
  }, [user?.phone]);

  // Countdown for Resend OTP cooldown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Countdown for 5-minute OTP expiration
  useEffect(() => {
    if (!otpExpiresAt) {
      setExpirySeconds(0);
      return;
    }
    const updateRemaining = () => {
      const diff = Math.max(0, Math.floor((new Date(otpExpiresAt).getTime() - Date.now()) / 1000));
      setExpirySeconds(diff);
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [otpExpiresAt]);

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setLoading('deleteAccount');
    setDeleteError('');
    try {
      await API.delete('/auth/account');
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Failed to delete account. Please check your password.');
    } finally {
      setLoading('');
    }
  };

  if (!user) {
    return null;
  }

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleDigitChange = (index, rawValue) => {
    const val = rawValue.replace(/\D/g, '');
    if (!val) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Handle multi-character input or fast typing
    if (val.length > 1) {
      const chars = val.slice(0, OTP_LENGTH).split('');
      const next = [...digits];
      chars.forEach((ch, idx) => {
        if (index + idx < OTP_LENGTH) next[index + idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(index + chars.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = val;
    setDigits(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      } else {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const otpCode = digits.join('');

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otpCode.length !== OTP_LENGTH) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }
    setLoading('emailConfirm');
    setError('');
    setMessage('');
    try {
      const { data } = await API.post('/auth/verification/email/confirm', { code: otpCode });
      if (data.token && data.user) {
        login(data.token, data.user, data.donorProfile || null, null);
      } else if (data.user) {
        updateUser(data.user);
      }
      setMessage(data.message || 'Email verified successfully!');
      const target =
        intendedFrom && intendedFrom !== '/verify-account'
          ? intendedFrom
          : getDashboardPath(data.user?.role || user.role);
      setTimeout(() => {
        navigate(target, { replace: true });
      }, 900);
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setLoading('');
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setLoading('emailSend');
    setError('');
    setMessage('');
    try {
      const { data } = await API.post('/auth/verification/email/send');
      setMessage(data.message || 'A new 6-digit code has been sent to your email.');
      if (data.otpExpiresAt) setOtpExpiresAt(data.otpExpiresAt);
      setResendCooldown(data.resendCooldownSeconds || 60);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } catch (err) {
      const data = err.response?.data;
      setError(data?.message || 'Could not send verification code.');
      if (data?.waitSeconds) setResendCooldown(data.waitSeconds);
    } finally {
      setLoading('');
    }
  };

  const handleUpdatePhone = async (e) => {
    e.preventDefault();
    setLoading('phoneUpdate');
    setError('');
    setMessage('');
    try {
      const { data } = await API.put('/auth/profile', { phone });
      if (data.user) updateUser(data.user);
      setMessage(data.message || 'Contact number updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save phone number.');
    } finally {
      setLoading('');
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-offwhite flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-bordergrey shadow-xl max-w-xl w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2.5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center">
            {user.emailVerified ? (
              <ShieldCheck className="w-7 h-7 text-emerald-600" />
            ) : (
              <MailCheck className="w-7 h-7" />
            )}
          </div>
          <span className="inline-block text-[11px] uppercase tracking-[0.2em] font-semibold text-burgundy">
            Account Security
          </span>
          <h1 className="font-editorial text-3xl font-bold text-darktext">
            {user.emailVerified ? 'Email Verified & Active' : 'Verify Your Email Address'}
          </h1>
          <p className="text-xs text-subtext max-w-md mx-auto">
            {user.emailVerified
              ? 'Your email has been verified. You have full access to your role dashboard and contact preferences.'
              : `Enter the 6-digit verification code sent to ${user.email}. Your dashboard remains locked until verification succeeds.`}
          </p>
        </div>

        {message && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* OTP Verification Card (when unverified) */}
        {!user.emailVerified ? (
          <form onSubmit={handleVerifyOtp} className="rounded-2xl border border-bordergrey bg-offwhite/50 p-6 space-y-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-darktext truncate max-w-[240px]">{user.email}</span>
              {expirySeconds > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-burgundy/10 text-burgundy font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  Expires in {formatTimer(expirySeconds)}
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
                  Pending Verification
                </span>
              )}
            </div>

            {/* 6 Separate OTP Input Boxes */}
            <div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  aria-label={`OTP digit ${index + 1}`}
                  className="w-11 h-13 sm:w-13 sm:h-14 text-center text-xl font-bold text-darktext bg-white border-2 border-bordergrey rounded-xl focus:border-burgundy focus:ring-4 focus:ring-burgundy/10 focus:outline-none transition-all shadow-sm"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={Boolean(loading) || otpCode.length !== OTP_LENGTH}
              className="w-full py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-sm font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{loading === 'emailConfirm' ? 'Verifying Code...' : 'Verify Email & Unlock Dashboard'}</span>
              {loading !== 'emailConfirm' && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-subtext">Didn't receive the email?</span>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={Boolean(loading) || resendCooldown > 0}
                className="inline-flex items-center gap-1.5 font-semibold text-burgundy hover:underline disabled:text-subtext disabled:no-underline"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading === 'emailSend' ? 'animate-spin' : ''}`} />
                {resendCooldown > 0
                  ? `Resend available in ${resendCooldown}s`
                  : loading === 'emailSend'
                  ? 'Sending...'
                  : 'Resend OTP'}
              </button>
            </div>
          </form>
        ) : (
          /* Verified State: Show Dashboard CTA + Optional Phone Profile Update */
          <div className="space-y-5">
            <Link
              to={getDashboardPath(user.role)}
              className="w-full py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-sm font-semibold shadow-md flex items-center justify-center gap-2 hover:shadow-lg transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Go to Your Dashboard</span>
            </Link>

            <form onSubmit={handleUpdatePhone} className="border border-bordergrey rounded-2xl p-5 space-y-3 bg-offwhite/50">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <h3 className="font-semibold text-sm text-darktext flex items-center gap-2">
                    <Phone className="w-4 h-4 text-burgundy" />
                    <span>Mobile Contact Number</span>
                  </h3>
                  <p className="text-xs text-subtext mt-0.5">
                    Saved as a profile contact detail (E.164 format, e.g. +919876543210).
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  {user.phone ? 'Saved' : 'Optional'}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  placeholder="+919876543210"
                  className="min-w-0 flex-1 text-sm px-3.5 py-2 rounded-xl border border-bordergrey bg-white focus:outline-none focus:border-burgundy"
                />
                <button
                  type="submit"
                  disabled={Boolean(loading)}
                  className="px-4 py-2 rounded-xl bg-darktext hover:bg-burgundy text-white text-xs font-semibold transition shrink-0"
                >
                  {loading === 'phoneUpdate' ? 'Saving...' : 'Save Number'}
                </button>
              </div>
            </form>
          </div>
        )}
        {/* Danger Zone: Delete Account */}
        <div className="border border-red-200 rounded-2xl p-5 bg-red-50/40 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-sm text-red-800 flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                <span>Delete Account</span>
              </h3>
              <p className="text-xs text-red-700/80 mt-0.5">
                Permanently remove your BloodConnect account and associated profile data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeletePassword('');
                setDeleteError('');
                setShowDeleteModal(true);
              }}
              className="px-4 py-2 rounded-full border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-600 hover:text-white transition shrink-0"
            >
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5">
            <div className="flex items-center justify-between border-b border-bordergrey pb-3">
              <h3 className="font-editorial text-xl font-bold text-red-700">Confirm Account Deletion</h3>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-subtext leading-relaxed">
              This action is permanent and cannot be undone. Are you sure you want to permanently delete <strong>{user.email}</strong>?
            </p>
            {deleteError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {deleteError}
              </div>
            )}
            <form onSubmit={handleDeleteAccount} className="space-y-4">
              
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-5 py-2 rounded-full border border-bordergrey text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading === 'deleteAccount'}
                  className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition disabled:opacity-60"
                >
                  {loading === 'deleteAccount' ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
