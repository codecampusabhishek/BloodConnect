import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Droplet,
  Menu,
  X,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  HeartPulse,
  ArrowRight
} from 'lucide-react';
import { useAuth, getDashboardPath } from '../context/AuthContext';

const ROLE_LABELS = {
  donor: 'Voluntary Donor',
  recipient: 'Recipient',
  admin: 'Chief Admin'
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const dashboardPath = user ? getDashboardPath(user.role) : '/login';

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/about', label: 'About' },
    { to: '/services', label: 'Services' },
    { to: '/find-donors', label: 'Find Donors' },
    ...(user && user.emailVerified ? [{ to: dashboardPath, label: 'Dashboard' }] : []),
    { to: '/emergency', label: 'Emergency SOS', isEmergency: true }
  ];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'BC';

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-bordergrey/80 shadow-[0_4px_24px_-12px_rgba(0,0,0,0.08)] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo & Wordmark */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-burgundy to-burgundy-dark flex items-center justify-center text-white shadow-md shadow-burgundy/20 transition-transform duration-200 group-hover:scale-105">
            <Droplet className="w-5 h-5 fill-current" />
          </div>
          <div className="flex flex-col">
            <span className="font-editorial text-2xl font-bold tracking-tight text-burgundy leading-none">
              Blood<span className="text-darktext">Connect</span>
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-subtext font-semibold mt-1">
              Humanitarian Network
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links inside Clean Pill Container */}
        <nav
          className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-offwhite border border-bordergrey/90 shadow-inner"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => {
                if (item.isEmergency) {
                  return `relative px-3.5 py-2 rounded-full text-xs xl:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'bg-burgundy-crimson text-white shadow-sm shadow-burgundy/25'
                      : 'text-burgundy-crimson bg-burgundy/10 hover:bg-burgundy/15'
                  }`;
                }
                return `relative px-3.5 py-2 rounded-full text-xs xl:text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-burgundy font-semibold shadow-sm border border-bordergrey/60'
                    : 'text-darktext/80 hover:text-burgundy hover:bg-white/70'
                }`;
              }}
            >
              {({ isActive }) => (
                <>
                  {item.isEmergency && (
                    <span
                      className={`w-2 h-2 rounded-full animate-pulse ${
                        isActive ? 'bg-white' : 'bg-burgundy-crimson'
                      }`}
                    />
                  )}
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Right Authentication Section */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {!user ? (
            <>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-bordergrey bg-white text-xs font-semibold text-darktext hover:border-burgundy hover:text-burgundy transition-all"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-burgundy" />
                <span>Admin</span>
              </Link>
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-full text-xs xl:text-sm font-semibold text-darktext hover:text-burgundy hover:bg-neutralgrey/70 transition-all"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-xs xl:text-sm font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg hover:shadow-burgundy/30 transition-all duration-200 hover:-translate-y-0.5"
              >
                <HeartPulse className="w-4 h-4" />
                <span>Become a Donor</span>
              </Link>
            </>
          ) : !user.emailVerified ? (
            <div className="flex items-center gap-2.5">
              <div className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-xs font-semibold text-darktext max-w-[130px] truncate">
                  {user.name}
                </span>
              </div>
              <Link
                to="/verify-account"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-burgundy text-white text-xs font-semibold shadow-sm hover:bg-burgundy-dark transition-all"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Verify Email</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-bordergrey text-xs font-semibold text-subtext hover:text-burgundy hover:border-burgundy/40 transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-full bg-white border border-bordergrey shadow-sm hover:border-burgundy/40 hover:shadow transition-all"
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-burgundy to-burgundy-dark text-white text-xs font-bold flex items-center justify-center shadow-sm">
                  {initials}
                </div>
                <div className="text-left leading-tight">
                  <div className="text-xs font-semibold text-darktext max-w-[120px] truncate">
                    {user.name}
                  </div>
                  <div className="text-[10px] font-medium text-burgundy">
                    {ROLE_LABELS[user.role] || user.role}
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-subtext transition-transform duration-200 ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2.5 w-64 rounded-2xl bg-white border border-bordergrey shadow-xl p-2 z-50"
                >
                  <div className="px-3 py-2.5 border-b border-bordergrey/70 mb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-darktext truncate">{user.name}</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </span>
                    </div>
                    <p className="text-[11px] text-subtext truncate mt-0.5">{user.email}</p>
                  </div>

                  <Link
                    to={dashboardPath}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-darktext hover:bg-burgundy/5 hover:text-burgundy transition"
                  >
                    <LayoutDashboard className="w-4 h-4 text-burgundy" />
                    <span>{ROLE_LABELS[user.role] || 'User'} Dashboard</span>
                  </Link>

                  <Link
                    to={`${dashboardPath}?tab=profile`}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-darktext hover:bg-neutralgrey transition"
                  >
                    <UserCheck className="w-4 h-4 text-subtext" />
                    <span>Profile & Account Settings</span>
                  </Link>

                  <div className="my-1 border-t border-bordergrey/70" />

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile / Tablet Hamburger Button */}
        <div className="lg:hidden flex items-center gap-2">
          {user && !user.emailVerified && (
            <Link
              to="/verify-account"
              className="px-3 py-1.5 rounded-full bg-burgundy text-white text-xs font-semibold"
            >
              Verify Email
            </Link>
          )}
          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-2.5 rounded-xl border border-bordergrey bg-white text-darktext hover:text-burgundy hover:border-burgundy/40 transition focus:outline-none"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Slide-Out Drawer */}
      <div
        className={`lg:hidden overflow-hidden transition-all duration-300 ease-in-out ${
          mobileMenuOpen ? 'max-h-[650px] opacity-100 border-t border-bordergrey' : 'max-h-0 opacity-0'
        } bg-white/95 backdrop-blur-xl`}
      >
        <div className="px-4 py-4 space-y-1.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition ${
                  item.isEmergency
                    ? isActive
                      ? 'bg-burgundy-crimson text-white font-semibold'
                      : 'bg-burgundy/5 text-burgundy-crimson font-semibold'
                    : isActive
                    ? 'bg-burgundy/10 text-burgundy font-semibold'
                    : 'text-darktext hover:bg-neutralgrey'
                }`
              }
            >
              <span className="flex items-center gap-2">
                {item.isEmergency && <span className="w-2 h-2 rounded-full bg-current animate-pulse" />}
                {item.label}
              </span>
              <ArrowRight className="w-4 h-4 opacity-40" />
            </NavLink>
          ))}

          <div className="pt-3 mt-3 border-t border-bordergrey space-y-2.5">
            {!user ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-4 rounded-full border border-bordergrey text-center text-sm font-semibold text-darktext hover:border-burgundy"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-4 rounded-full bg-burgundy text-center text-sm font-semibold text-white shadow-sm"
                  >
                    Become a Donor
                  </Link>
                </div>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full border border-bordergrey bg-offwhite text-xs font-semibold text-darktext hover:border-burgundy"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-burgundy" />
                  <span>Admin Portal</span>
                </Link>
              </div>
            ) : !user.emailVerified ? (
              <div className="space-y-2.5">
                <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-darktext">{user.name}</span>
                  <span className="text-[11px] font-semibold text-amber-700">Email Unverified</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/verify-account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-4 rounded-full bg-burgundy text-white text-center text-xs font-semibold"
                  >
                    Verify Your Email
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="py-2.5 px-4 rounded-full border border-bordergrey text-center text-xs font-semibold text-subtext"
                  >
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="px-4 py-2.5 rounded-xl bg-offwhite border border-bordergrey flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-burgundy text-white text-xs font-bold flex items-center justify-center">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-darktext truncate">{user.name}</div>
                    <div className="text-[11px] text-burgundy font-medium">
                      {ROLE_LABELS[user.role] || user.role} • Email Verified
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={`${dashboardPath}?tab=profile`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 rounded-full border border-bordergrey text-center text-xs font-semibold text-darktext"
                  >
                    Profile Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="py-2 rounded-full border border-red-200 text-center text-xs font-semibold text-red-600"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}