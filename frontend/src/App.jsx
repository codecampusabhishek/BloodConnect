import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Droplet } from 'lucide-react';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

import { useAuth, getDashboardPath } from './context/AuthContext';

import Home from './pages/Home';
import About from './pages/About';
import Services from './pages/Services';
import FindDonors from './pages/FindDonors';
import Emergency from './pages/Emergency';
import Rewards from './pages/Rewards';
import DonorTrust from './pages/DonorTrust';

import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import Register from './pages/Register';
import VerifyAccount from './pages/VerifyAccount';

import DonorDashboard from './pages/DonorDashboard';
import RecipientDashboard from './pages/RecipientDashboard';
import AdminDashboard from './pages/AdminDashboard';

function FullPageLoader() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 bg-offwhite">
      <div className="w-12 h-12 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center animate-pulse">
        <Droplet className="w-6 h-6 fill-burgundy" />
      </div>
      <div className="text-center space-y-1">
        <p className="text-sm font-semibold text-darktext">Verifying session...</p>
        <p className="text-xs text-subtext">Securing your BloodConnect workspace</p>
      </div>
    </div>
  );
}

function Protected({ roles, requireVerified = true, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Strictly block dashboard and protected routes until email OTP is verified
  if (requireVerified && !user.emailVerified) {
    return <Navigate to="/verify-account" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.emailVerified ? getDashboardPath(user.role) : '/verify-account'} replace />;
  }

  return children;
}

export default function App() {
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-offwhite text-darktext">
      <Navbar />

      <main className="flex-1">
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/find-donors" element={<FindDonors />} />
          <Route path="/emergency" element={<Emergency />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/donor-trust" element={<DonorTrust />} />

          {/* Authentication routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/verify-account"
            element={
              <Protected requireVerified={false}>
                <VerifyAccount />
              </Protected>
            }
          />

          {/* Role-specific protected dashboards (strictly require emailVerified === true) */}
          <Route
            path="/donor/dashboard"
            element={
              <Protected roles={['donor']}>
                <DonorDashboard />
              </Protected>
            }
          />

          <Route
            path="/recipient/dashboard"
            element={
              <Protected roles={['recipient']}>
                <RecipientDashboard />
              </Protected>
            }
          />

          <Route
            path="/admin/dashboard"
            element={
              <Protected roles={['admin']}>
                <AdminDashboard />
              </Protected>
            }
          />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}