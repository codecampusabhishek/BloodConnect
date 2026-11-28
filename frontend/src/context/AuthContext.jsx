import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import API from '../services/api';

const AuthContext = createContext();

export function getDashboardPath(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'donor') return '/donor/dashboard';
  return '/recipient/dashboard';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [donorProfile, setDonorProfile] = useState(null);
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('bloodconnect_token'));
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem('bloodconnect_token');
    setToken(null);
    setUser(null);
    setDonorProfile(null);
    setOtpExpiresAt(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('bloodconnect_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await API.get('/auth/me');
      if (res.data && res.data.success) {
        setUser(res.data.user);
        setDonorProfile(res.data.donorProfile || null);
        setOtpExpiresAt(res.data.otpExpiresAt || null);
        return res.data.user;
      }
      logout();
      return null;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  const login = (tokenData, userData, profileData = null, expiresAt = null) => {
    if (tokenData) {
      localStorage.setItem('bloodconnect_token', tokenData);
      setToken(tokenData);
    }
    setUser(userData || null);
    setDonorProfile(profileData || null);
    if (expiresAt) setOtpExpiresAt(expiresAt);
  };

  const updateUser = (changes) => {
    setUser((current) => (current ? { ...current, ...changes } : current));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        donorProfile,
        token,
        loading,
        otpExpiresAt,
        setOtpExpiresAt,
        login,
        logout,
        refreshUser,
        setDonorProfile,
        updateUser,
        getDashboardPath
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
