
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  Phone,
  Droplet,
  ArrowRight,
  AlertCircle,
  HeartHandshake
} from 'lucide-react';
import API from '../services/api';
import { useAuth, getDashboardPath } from '../context/AuthContext';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'donor',
    bloodGroup: 'O+',
    city: '',
    phone: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (user) {
      navigate(
        user.emailVerified
          ? getDashboardPath(user.role)
          : '/verify-account',
        { replace: true }
      );
    }
  }, [user, navigate]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const digits = formData.phone.replace(/\D/g, '');
      if (digits.length > 0 && digits.length !== 10) {
        setError('Please enter a valid 10-digit mobile number after +91.');
        setLoading(false);
        return;
      }

      const payload = {
        ...formData,
        phone: digits ? `+91${digits}` : ''
      };
      const res = await API.post('/auth/register', payload);

      login(
        res.data.token,
        res.data.user,
        res.data.donorProfile,
        res.data.otpExpiresAt || null
      );

      navigate('/verify-account', {
        state: {
          from: location.state?.from,
          notice: res.data.message,
          emailDeliveryError: res.data.emailDeliveryError || null
        },
        replace: true
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Registration failed. Please check your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-offwhite flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-3xl border border-bordergrey shadow-xl overflow-hidden">

        {/* Left Info Panel */}
        <div className="lg:col-span-2 bg-gradient-to-br from-burgundy via-burgundy-dark to-[#570D16] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
              <HeartHandshake className="w-6 h-6 text-white" />
            </div>

            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-white/75">
                Join the Humanitarian Registry
              </span>

              <h1 className="font-editorial text-3xl font-bold leading-tight">
                One verified account can help save three lives.
              </h1>

              <p className="text-xs text-white/80 leading-relaxed">
                Register as a voluntary donor or recipient family. After
                registration, you will verify your email with a 6-digit OTP
                before accessing your dashboard.
              </p>
            </div>
          </div>

          <div className="mt-8 p-4 rounded-2xl bg-white/10 border border-white/15 space-y-2 text-xs">
            <p className="font-semibold text-white">
              2-Step Account Activation
            </p>
            <p className="text-white/75">
              1. Complete your registration details
            </p>
            <p className="text-white/75">
              2. Enter the 6-digit OTP sent to your email
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-3 p-8 sm:p-10 space-y-5">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-darktext">
              Create Account
            </h2>

            <p className="text-xs text-subtext mt-1">
              Password must be at least 8 characters. Phone is optional
              (E.164 format).
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">

            {/* Name and Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                  Full Name
                </label>

                <div className="relative">
                  <User className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />

                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        name: e.target.value
                      })
                    }
                    className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />

                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        email: e.target.value
                      })
                    }
                    className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
              </div>
            </div>

            {/* Role and Blood Group / City */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                  Account Role
                </label>

                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      role: e.target.value
                    })
                  }
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white font-semibold focus:outline-none focus:border-burgundy"
                >
                  <option value="donor">Voluntary Donor</option>
                  <option value="recipient">Recipient / Patient</option>
                </select>
              </div>

              {formData.role === 'donor' ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    Blood Group
                  </label>

                  <div className="relative">
                    <Droplet className="w-4 h-4 text-burgundy absolute left-3.5 top-1/2 -translate-y-1/2" />

                    <select
                      value={formData.bloodGroup}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          bloodGroup: e.target.value
                        })
                      }
                      className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white font-bold text-burgundy focus:outline-none focus:border-burgundy"
                    >
                      {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    City / Region
                  </label>

                  <div className="relative">
                    <MapPin className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />

                    <input
                      type="text"
                      required
                      value={formData.city}
                      placeholder="Enter your city"
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          city: e.target.value
                        })
                      }
                      className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Donor City and Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {formData.role === 'donor' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    City / Region
                  </label>

                  <div className="relative">
                    <MapPin className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />

                    <input
                      type="text"
                      required
                      value={formData.city}
                      placeholder="Enter your city"
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          city: e.target.value
                        })
                      }
                      className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                    />
                  </div>
                </div>
              )}

              <div className={formData.role !== 'donor' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                  Phone <span className="normal-case text-subtext font-normal">(optional, +91 India)</span>
                </label>

                <div className="flex items-stretch rounded-xl border border-bordergrey bg-offwhite/50 focus-within:bg-white focus-within:border-burgundy overflow-hidden transition-colors">
                  <div className="inline-flex items-center gap-1.5 px-3 bg-neutralgrey/80 border-r border-bordergrey text-xs font-bold text-darktext select-none shrink-0">
                    <Phone className="w-3.5 h-3.5 text-burgundy" />
                    <span>+91</span>
                  </div>

                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={formData.phone}
                    onChange={(e) => {
                      let digits = e.target.value.replace(/\D/g, '');
                      if (digits.length > 10 && digits.startsWith('91')) {
                        digits = digits.slice(2);
                      }
                      setFormData({
                        ...formData,
                        phone: digits.slice(0, 10)
                      });
                    }}
                    placeholder="9876543210"
                    className="w-full text-sm px-3.5 py-2.5 bg-transparent focus:outline-none"
                  />
                </div>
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
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      password: e.target.value
                    })
                  }
                  className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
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

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-sm font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>
                {loading
                  ? 'Creating Account...'
                  : 'Create Account & Send OTP'}
              </span>

              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Sign In */}
          <div className="text-center text-xs text-subtext">
            Already have an account?{' '}

            <Link
              to="/login"
              className="text-burgundy font-semibold hover:underline"
            >
              Sign In Here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
