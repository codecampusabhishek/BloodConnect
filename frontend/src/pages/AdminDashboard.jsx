import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  Siren,
  CheckCircle2,
  AlertCircle,
  Droplet,
  ShieldCheck,
  Search,
  FileCheck2,
  Activity,
  MailCheck,
  MailWarning,
  ClipboardList,
  UserCheck,
  RefreshCw,
  Save,
  MapPin,
  Phone,
  X,
  Plus,
  Edit3,
  Trash2,
  Award,
  HeartHandshake,
  FileText,
  ExternalLink
} from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import AccountSecurityPanel from '../components/AccountSecurityPanel';
import { openVerificationDocument } from '../utils/verificationDoc';

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export default function AdminDashboard() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [donorsList, setDonorsList] = useState([]);
  const [requests, setRequests] = useState([]);
  const [queue, setQueue] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [banner, setBanner] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [inspectedUser, setInspectedUser] = useState(null);

  const [donorSearch, setDonorSearch] = useState('');
  const [donorGroupFilter, setDonorGroupFilter] = useState('ALL');

  const [reqFilter, setReqFilter] = useState('ALL');
  const [reqSearch, setReqSearch] = useState('');

  const [verifFilter, setVerifFilter] = useState('PENDING');
  const [reviewNotes, setReviewNotes] = useState('');

  const [auditSearch, setAuditSearch] = useState('');

  // Create User Modal
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'donor',
    bloodGroup: 'O+',
    city: 'Mathura',
    phone: '',
    isVerified: true,
    emailVerified: true
  });
  const [createUserOtp, setCreateUserOtp] = useState('');
  const [sendingCreateOtp, setSendingCreateOtp] = useState(false);
  const [createOtpCooldown, setCreateOtpCooldown] = useState(0);
  const [createOtpSentTo, setCreateOtpSentTo] = useState('');
  const [createModalFeedback, setCreateModalFeedback] = useState(null);

  useEffect(() => {
    if (createOtpCooldown <= 0) return;
    const t = setTimeout(() => setCreateOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [createOtpCooldown]);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState(null);
  const [savingEditUser, setSavingEditUser] = useState(false);

  // Record Donation Modal
  const [donationTarget, setDonationTarget] = useState(null);
  const [donationForm, setDonationForm] = useState({
    donorProfileId: '',
    hospitalName: 'District Hospital & Blood Bank, Mathura',
    unitsDonated: 1
  });
  const [recordingDonation, setRecordingDonation] = useState(false);

  // Confirm Delete Modal (for User, DonorProfile, or BloodRequest)
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deletingItem, setDeletingItem] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    notificationPreferences: {
      email: user?.notificationPreferences?.email ?? true,
      emergencySOS: user?.notificationPreferences?.emergencySOS ?? true
    }
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (
      tabParam &&
      ['overview', 'users', 'donors', 'requests', 'verifications', 'audit', 'profile'].includes(tabParam)
    ) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const changeTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId }, { replace: true });
  };

  const fetchAdminData = async () => {
    setRefreshing(true);
    try {
      const [statsRes, usersRes, donorsRes, reqRes, queueRes, logsRes, meRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/users'),
        API.get('/admin/donors'),
        API.get('/requests'),
        API.get('/verification/queue'),
        API.get('/admin/audit-logs'),
        API.get('/auth/me')
      ]);
      if (statsRes.data) setStats(statsRes.data.stats);
      if (usersRes.data) setUsers(usersRes.data.users || []);
      if (donorsRes.data) setDonorsList(donorsRes.data.donors || []);
      if (reqRes.data) setRequests(reqRes.data.requests || []);
      if (queueRes.data) setQueue(queueRes.data.queue || []);
      if (logsRes.data) setAuditLogs(logsRes.data.logs || []);
      if (meRes.data?.user) {
        updateUser(meRes.data.user);
        setProfileForm({
          name: meRes.data.user.name || '',
          phone: meRes.data.user.phone || '',
          city: meRes.data.user.city || '',
          notificationPreferences: {
            email: meRes.data.user.notificationPreferences?.email ?? true,
            emergencySOS: meRes.data.user.notificationPreferences?.emergencySOS ?? true
          }
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleReview = async (id, status) => {
    try {
      const res = await API.put(`/verification/${id}/review`, {
        status,
        reviewNotes: reviewNotes.trim() || `Administrative review: ${status}`
      });
      setReviewNotes('');
      setBanner({ type: 'success', text: res.data?.message || `Verification ${status.toLowerCase()}.` });
      fetchAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to update verification status.' });
    }
  };

  const handleViewDocument = async (documentUrl) => {
    try {
      await openVerificationDocument(documentUrl);
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Unable to open verification document.' });
    }
  };

  const handleToggleUser = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await API.put(`/admin/users/${id}/status`, { status: newStatus });
      setBanner({ type: 'success', text: res.data?.message || `User updated to ${newStatus}.` });
      fetchAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to update user status.' });
    }
  };

  const handleToggleUserVerify = async (id, currentVerified) => {
    try {
      const res = await API.put(`/admin/users/${id}/verify`, { isVerified: !currentVerified });
      setBanner({ type: 'success', text: res.data?.message || 'Verification flag updated.' });
      fetchAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to update user verification.' });
    }
  };

  const handleCloseRequest = async (id, status) => {
    try {
      const res = await API.put(`/requests/${id}/close`, { status });
      setBanner({ type: 'success', text: res.data?.message || `Request marked as ${status}.` });
      fetchAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to update blood request.' });
    }
  };

  const handleSendCreateUserOtp = async () => {
    const cleanEmail = String(newUserForm.email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setCreateModalFeedback({ type: 'error', text: 'Please enter a valid email address first.' });
      return;
    }
    setSendingCreateOtp(true);
    setCreateModalFeedback(null);
    try {
      const res = await API.post('/admin/users/send-otp', { email: cleanEmail });
      setCreateOtpSentTo(cleanEmail);
      setCreateOtpCooldown(res.data?.resendCooldownSeconds || 60);
      setCreateModalFeedback({
        type: 'success',
        text: res.data?.message || `6-digit verification OTP sent to ${cleanEmail}.`
      });
    } catch (err) {
      if (err.response?.data?.waitSeconds) {
        setCreateOtpCooldown(err.response.data.waitSeconds);
      }
      setCreateModalFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send verification OTP.'
      });
    } finally {
      setSendingCreateOtp(false);
    }
  };

  const resetCreateUserModal = () => {
    setShowCreateUser(false);
    setCreateUserOtp('');
    setCreateOtpSentTo('');
    setCreateOtpCooldown(0);
    setCreateModalFeedback(null);
    setNewUserForm({
      name: '',
      email: '',
      password: '',
      role: 'donor',
      bloodGroup: 'O+',
      city: 'Mathura',
      phone: '',
      isVerified: true,
      emailVerified: true
    });
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreateModalFeedback(null);

    const digits = newUserForm.phone.replace(/\D/g, '');
    if (digits.length > 0 && digits.length !== 10) {
      setCreateModalFeedback({ type: 'error', text: 'Please enter a valid 10-digit mobile number after +91.' });
      return;
    }

    const cleanOtp = createUserOtp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setCreateModalFeedback({ type: 'error', text: 'Please send and enter the 6-digit email verification OTP.' });
      return;
    }

    setCreatingUser(true);
    try {
      const payload = {
        ...newUserForm,
        phone: digits ? `+91${digits}` : '',
        otpCode: cleanOtp,
        emailVerified: true
      };
      const res = await API.post('/admin/users', payload);
      setBanner({ type: 'success', text: res.data?.message || 'User created successfully.' });
      resetCreateUserModal();
      fetchAdminData();
    } catch (err) {
      setCreateModalFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to create user.' });
    } finally {
      setCreatingUser(false);
    }
  };

  const handleSaveEditUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEditUser(true);
    try {
      const uid = editingUser._id || editingUser.id;
      const res = await API.put(`/admin/users/${uid}`, {
        name: editingUser.name,
        city: editingUser.city,
        phone: editingUser.phone,
        role: editingUser.role,
        bloodGroup: editingUser.bloodGroup,
        isAvailable: editingUser.isAvailable,
        isVerified: editingUser.isVerified,
        emailVerified: editingUser.emailVerified
      });
      setBanner({ type: 'success', text: res.data?.message || 'User updated.' });
      setEditingUser(null);
      fetchAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to update user.' });
    } finally {
      setSavingEditUser(false);
    }
  };

  const handleRecordDonation = async (e) => {
    e.preventDefault();
    setRecordingDonation(true);
    try {
      const res = await API.post('/admin/donations', donationForm);
      setBanner({ type: 'success', text: res.data?.message || 'Donation recorded successfully.' });
      setDonationTarget(null);
      fetchAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to record donation.' });
    } finally {
      setRecordingDonation(false);
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeletingItem(true);
    try {
      let res;
      if (confirmDelete.type === 'user') {
        res = await API.delete(`/admin/users/${confirmDelete.id}`);
      } else if (confirmDelete.type === 'donor') {
        res = await API.delete(`/admin/donors/${confirmDelete.id}`);
      } else if (confirmDelete.type === 'request') {
        res = await API.delete(`/admin/requests/${confirmDelete.id}`);
      }
      setBanner({ type: 'success', text: res?.data?.message || 'Deleted successfully.' });
      setConfirmDelete(null);
      fetchAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Deletion failed.' });
    } finally {
      setDeletingItem(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setBanner(null);
    try {
      const res = await API.put('/auth/profile', profileForm);
      if (res.data?.user) updateUser(res.data.user);
      setBanner({ type: 'success', text: res.data?.message || 'Admin profile updated successfully.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to update admin profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (statusFilter !== 'ALL' && (u.status || 'active') !== statusFilter) return false;
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.city?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  const filteredDonors = donorsList.filter((d) => {
    if (donorGroupFilter !== 'ALL' && d.bloodGroup !== donorGroupFilter) return false;
    const q = donorSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name?.toLowerCase().includes(q) ||
      d.email?.toLowerCase().includes(q) ||
      d.city?.toLowerCase().includes(q) ||
      d.bloodGroup?.toLowerCase().includes(q)
    );
  });

  const filteredRequests = requests.filter((r) => {
    if (reqFilter === 'SOS_ONLY' && !r.isEmergencySOS) return false;
    if (reqFilter === 'ACTIVE' && ['Fulfilled', 'Cancelled'].includes(r.status)) return false;
    if (reqFilter === 'FULFILLED' && r.status !== 'Fulfilled') return false;
    const q = reqSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.patientName?.toLowerCase().includes(q) ||
      r.hospitalName?.toLowerCase().includes(q) ||
      r.bloodGroup?.toLowerCase().includes(q) ||
      r.city?.toLowerCase().includes(q)
    );
  });

  const filteredQueue = queue.filter((item) => {
    if (verifFilter === 'ALL') return true;
    return item.status === verifFilter;
  });

  const filteredLogs = auditLogs.filter((log) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      log.action?.toLowerCase().includes(q) ||
      log.performedByName?.toLowerCase().includes(q) ||
      log.targetEntity?.toLowerCase().includes(q)
    );
  });

  const initials = (user?.name || 'CA')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-offwhite py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {banner && (
          <div
            className={`p-4 rounded-2xl border text-xs font-medium flex items-center justify-between gap-2.5 ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
            <button onClick={() => setBanner(null)} className="font-bold text-base leading-none">
              &times;
            </button>
          </div>
        )}

        {/* Top Admin Portal Header & Navigation Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-burgundy to-burgundy-dark text-white flex items-center justify-center shrink-0 shadow-lg shadow-burgundy/20">
                <span className="font-editorial text-2xl sm:text-3xl font-bold">{initials}</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] uppercase tracking-widest font-semibold text-burgundy">
                    Admin Portal • Central Authority
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                    <ShieldCheck className="w-3 h-3" />
                    Chief Admin
                  </span>
                </div>
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-darktext mt-0.5">
                  {user?.name || 'Chief Administrator Suite'}
                </h1>
                <p className="text-xs text-subtext mt-1 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-burgundy" />
                    {user?.city || 'Mathura'}
                  </span>
                  {user?.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-subtext" />
                      {user.phone}
                    </span>
                  )}
                  <span>{user?.email}</span>
                  <span>
                    ID: <strong className="text-darktext font-mono">{String(user?.id || user?._id || '—')}</strong>
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
              <button
                onClick={() => setShowCreateUser(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-xs font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add User / Donor</span>
              </button>
              <button
                onClick={() => {
                  if (donorsList.length > 0) {
                    setDonationForm({
                      donorProfileId: donorsList[0].id,
                      hospitalName: 'District Hospital & Blood Bank, Mathura',
                      unitsDonated: 1
                    });
                  }
                  setDonationTarget(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-burgundy/30 bg-burgundy/5 text-burgundy text-xs font-semibold hover:bg-burgundy hover:text-white transition"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Record Donation</span>
              </button>
              <button
                onClick={fetchAdminData}
                disabled={refreshing}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-offwhite border border-bordergrey text-xs font-semibold text-darktext hover:border-burgundy transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-burgundy ${refreshing ? 'animate-spin' : ''}`} />
                <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-4 border-t border-bordergrey/80">
            {[
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'users', label: `Users (${users.length})`, icon: Users },
              { id: 'donors', label: `Donors Registry (${donorsList.length})`, icon: HeartHandshake },
              { id: 'requests', label: `Requests & SOS (${requests.length})`, icon: ClipboardList },
              { id: 'verifications', label: `Verifications (${stats?.pendingVerifications ?? queue.length})`, icon: FileCheck2 },
              { id: 'audit', label: 'Audit Logs', icon: ShieldCheck },
              { id: 'profile', label: 'Admin Profile', icon: UserCheck }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => changeTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-burgundy text-white shadow-sm'
                      : 'bg-offwhite text-subtext hover:text-darktext border border-bordergrey/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover">
                <div className="flex items-center justify-between text-subtext">
                  <span className="text-xs uppercase font-semibold">Registered Donors</span>
                  <Users className="w-4 h-4 text-burgundy" />
                </div>
                <div className="font-editorial text-4xl font-bold text-darktext mt-2">{stats?.totalDonors ?? 0}</div>
                <p className="text-[11px] text-subtext mt-1">
                  {stats?.availableDonors ?? 0} available • {stats?.totalRecipients ?? 0} recipients
                </p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover">
                <div className="flex items-center justify-between text-subtext">
                  <span className="text-xs uppercase font-semibold">Active SOS Alerts</span>
                  <Siren className="w-4 h-4 text-burgundy-crimson" />
                </div>
                <div className="font-editorial text-4xl font-bold text-burgundy mt-2">{stats?.activeSOS ?? 0}</div>
                <p className="text-[11px] text-subtext mt-1">{stats?.activeRequests ?? 0} total active requests</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover">
                <div className="flex items-center justify-between text-subtext">
                  <span className="text-xs uppercase font-semibold">Fulfilled Requests</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="font-editorial text-4xl font-bold text-emerald-700 mt-2">
                  {stats?.fulfilledRequests ?? 0}
                </div>
                <p className="text-[11px] text-subtext mt-1">Completed transfusions</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover">
                <div className="flex items-center justify-between text-subtext">
                  <span className="text-xs uppercase font-semibold">Pending Verifications</span>
                  <FileCheck2 className="w-4 h-4 text-burgundy" />
                </div>
                <div className="font-editorial text-4xl font-bold text-darktext mt-2">
                  {stats?.pendingVerifications ?? 0}
                </div>
                <p className="text-[11px] text-subtext mt-1">{stats?.totalUsers ?? users.length} total accounts</p>
              </div>
            </div>

            {/* Blood Group Supply Distribution */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-darktext flex items-center gap-2">
                  <Droplet className="w-5 h-5 text-burgundy" />
                  <span>Donor Pool by Blood Group</span>
                </h2>
                <p className="text-xs text-subtext">Available vs total registered donors per ABO/Rh group</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {(stats?.bloodGroupDistribution || []).map((item) => (
                  <div
                    key={item.bloodGroup}
                    className="p-4 rounded-2xl bg-offwhite border border-bordergrey text-center space-y-1.5"
                  >
                    <div className="font-editorial text-2xl font-bold text-burgundy">{item.bloodGroup}</div>
                    <div className="text-xs font-bold text-darktext">{item.available} avail</div>
                    <div className="text-[11px] text-subtext">{item.total} total</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Verification Queue Preview */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-bold text-darktext">Document Verification Queue</h2>
                <button
                  onClick={() => changeTab('verifications')}
                  className="text-xs font-semibold text-burgundy hover:underline"
                >
                  Open Full Queue &rarr;
                </button>
              </div>
              {queue.filter((item) => item.status === 'PENDING').length === 0 ? (
                <p className="text-xs text-subtext py-4">No pending verification documents in queue.</p>
              ) : (
                <div className="space-y-3">
                  {queue
                    .filter((item) => item.status === 'PENDING')
                    .slice(0, 5)
                    .map((item) => (
                      <div
                        key={item._id || item.id}
                        className="p-4 rounded-2xl border border-bordergrey bg-offwhite/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-darktext">{item.entityName}</span>
                            <span className="px-2 py-0.5 rounded-full bg-white border border-bordergrey text-[10px] font-semibold">
                              {item.status}
                            </span>
                          </div>
                          <p className="text-xs text-subtext mt-0.5">
                            {item.entityType} • {item.documentType} • {item.requestedBy}
                          </p>
                          {item.documentUrl && (
                            <button
                              type="button"
                              onClick={() => handleViewDocument(item.documentUrl)}
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-burgundy hover:underline mt-1"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              {item.documentFileName || 'View Submitted Document'}
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReview(item._id || item.id, 'APPROVED')}
                            className="px-4 py-1.5 rounded-full bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReview(item._id || item.id, 'REJECTED')}
                            className="px-4 py-1.5 rounded-full bg-white border border-bordergrey text-darktext text-xs font-semibold hover:bg-neutralgrey transition"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: USERS MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-darktext">User Directory & Access Control</h2>
                <p className="text-xs text-subtext">Create, edit, verify, suspend, or remove platform accounts</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="text-xs px-3 py-2 rounded-full border border-bordergrey bg-offwhite font-semibold"
                >
                  <option value="ALL">All Roles</option>
                  <option value="donor">Donors</option>
                  <option value="recipient">Recipients</option>
                  <option value="admin">Admins</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="text-xs px-3 py-2 rounded-full border border-bordergrey bg-offwhite font-semibold"
                >
                  <option value="ALL">All Status</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, city..."
                    className="w-full text-xs pl-9 pr-4 py-2 rounded-full border border-bordergrey bg-offwhite focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
                <button
                  onClick={() => setShowCreateUser(true)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add User</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-bordergrey text-subtext uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Email OTP</th>
                    <th className="py-3 px-4">Doc ID</th>
                    <th className="py-3 px-4">Account</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordergrey/60 text-darktext">
                  {filteredUsers.map((u) => {
                    const uid = u._id || u.id;
                    const isSelf = String(uid) === String(user?.id || user?._id);
                    return (
                      <tr key={uid} className="hover:bg-offwhite/80 transition">
                        <td className="py-3 px-4">
                          <div className="font-semibold flex items-center gap-1.5">
                            <span>{u.name}</span>
                            {u.bloodGroup && (
                              <span className="px-1.5 py-0.5 rounded bg-burgundy/10 text-burgundy text-[10px] font-bold">
                                {u.bloodGroup}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-subtext">{u.email}</div>
                          <div className="text-[10px] font-mono text-burgundy/80 mt-0.5">{uid}</div>
                        </td>
                        <td className="py-3 px-4 capitalize font-medium">{u.role?.replace('_', ' ')}</td>
                        <td className="py-3 px-4 text-subtext">{u.city || '—'}</td>
                        <td className="py-3 px-4">
                          {u.emailVerified ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[10px]">
                              <MailCheck className="w-3 h-3" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold text-[10px]">
                              <MailWarning className="w-3 h-3" /> Pending
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleUserVerify(uid, u.isVerified)}
                            title="Toggle Medical ID verification"
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition ${
                              u.isVerified
                                ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                : 'bg-neutralgrey text-subtext hover:bg-bordergrey'
                            }`}
                          >
                            {u.isVerified ? 'Approved' : 'Unverified'}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              u.status === 'suspended' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {u.status || 'active'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => setInspectedUser(u)}
                            className="px-2.5 py-1 rounded-full border border-bordergrey hover:border-darktext font-semibold transition"
                          >
                            View
                          </button>
                          <button
                            onClick={() => setEditingUser({ ...u })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-bordergrey hover:border-burgundy hover:text-burgundy font-semibold transition"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          {!isSelf && (
                            <>
                              <button
                                onClick={() => handleToggleUser(uid, u.status || 'active')}
                                className="px-2.5 py-1 rounded-full border border-bordergrey hover:border-amber-500 hover:text-amber-700 font-semibold transition"
                              >
                                {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                              </button>
                              <button
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'user',
                                    id: uid,
                                    label: `${u.name} (${u.email})`
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-200 text-red-600 hover:bg-red-600 hover:text-white font-semibold transition"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: DONORS REGISTRY */}
        {activeTab === 'donors' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-darktext">Donor Profiles & Donation Ledger</h2>
                <p className="text-xs text-subtext">
                  Manage active donor availability, record verified donations, or clean up orphaned profiles
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={donorGroupFilter}
                  onChange={(e) => setDonorGroupFilter(e.target.value)}
                  className="text-xs px-3 py-2 rounded-full border border-bordergrey bg-offwhite font-bold text-burgundy"
                >
                  <option value="ALL">All Blood Groups</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={donorSearch}
                    onChange={(e) => setDonorSearch(e.target.value)}
                    placeholder="Search donor, email, city..."
                    className="w-full text-xs pl-9 pr-4 py-2 rounded-full border border-bordergrey bg-offwhite focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-bordergrey text-subtext uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Donor</th>
                    <th className="py-3 px-4">Group</th>
                    <th className="py-3 px-4">City / Area</th>
                    <th className="py-3 px-4">Availability</th>
                    <th className="py-3 px-4">Donations / Pts</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordergrey/60 text-darktext">
                  {filteredDonors.map((d) => (
                    <tr key={d.id} className="hover:bg-offwhite/80 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold flex items-center gap-2">
                          <span>{d.name}</span>
                          {d.orphaned && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              No User Linked
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-subtext">{d.email || 'Orphaned Profile'}</div>
                      </td>
                      <td className="py-3 px-4 font-editorial text-lg font-bold text-burgundy">{d.bloodGroup}</td>
                      <td className="py-3 px-4 text-subtext">
                        <div className="text-darktext font-medium">{d.city}</div>
                        <div className="text-[11px]">{d.addressApprox}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            d.isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {d.isAvailable ? 'Available' : 'Resting / Away'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <strong>{d.totalDonations}</strong> units •{' '}
                        <span className="text-burgundy font-semibold">{d.rewardPoints} pts</span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => {
                            setDonationForm({
                              donorProfileId: d.id,
                              hospitalName: 'District Hospital & Blood Bank, Mathura',
                              unitsDonated: 1
                            });
                            setDonationTarget(d);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-700 hover:text-white transition"
                        >
                          <Award className="w-3 h-3" />
                          <span>+ Donation</span>
                        </button>
                        <button
                          onClick={() =>
                            setConfirmDelete({
                              type: 'donor',
                              id: d.id,
                              label: `Donor Profile "${d.name}" (${d.bloodGroup})`
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-200 text-red-600 hover:bg-red-600 hover:text-white font-semibold transition"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: REQUESTS & SOS OVERSIGHT */}
        {activeTab === 'requests' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-darktext">Requests & SOS Control</h2>
                <p className="text-xs text-subtext">Monitor, resolve, cancel, or remove blood requests & SOS broadcasts</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'SOS_ONLY', label: 'SOS Only' },
                  { id: 'ACTIVE', label: 'Active' },
                  { id: 'FULFILLED', label: 'Fulfilled' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setReqFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      reqFilter === f.id
                        ? 'bg-burgundy text-white'
                        : 'bg-offwhite border border-bordergrey text-subtext'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                <input
                  type="text"
                  value={reqSearch}
                  onChange={(e) => setReqSearch(e.target.value)}
                  placeholder="Search patient, hospital, group..."
                  className="text-xs px-3.5 py-1.5 rounded-full border border-bordergrey bg-offwhite focus:bg-white focus:outline-none focus:border-burgundy"
                />
              </div>
            </div>

            {filteredRequests.length === 0 ? (
              <p className="text-xs text-subtext py-8 text-center">No matching blood requests found.</p>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((req) => {
                  const reqId = req._id || req.id;
                  const isClosed = ['Fulfilled', 'Cancelled'].includes(req.status);
                  return (
                    <div
                      key={reqId}
                      className="p-4 rounded-2xl border border-bordergrey bg-offwhite/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-burgundy text-white flex items-center justify-center font-editorial text-xl font-bold shrink-0">
                          {req.bloodGroup}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-darktext">{req.patientName}</span>
                            {req.isEmergencySOS && (
                              <span className="px-2 py-0.5 rounded-full bg-burgundy text-white text-[10px] font-bold uppercase">
                                SOS
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full bg-white border border-bordergrey text-[10px] font-bold uppercase">
                              {req.status}
                            </span>
                          </div>
                          <p className="text-xs text-subtext mt-0.5">
                            {req.hospitalName} ({req.city}) • By <strong>{req.requesterName}</strong> • Units:{' '}
                            <strong>{req.unitsNeeded}</strong> • Responses:{' '}
                            <strong>{req.donorResponses?.length || 0}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        {!isClosed && (
                          <>
                            <button
                              onClick={() => handleCloseRequest(reqId, 'Fulfilled')}
                              className="px-4 py-1.5 rounded-full bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition"
                            >
                              Mark Fulfilled
                            </button>
                            <button
                              onClick={() => handleCloseRequest(reqId, 'Cancelled')}
                              className="px-4 py-1.5 rounded-full bg-white border border-bordergrey text-darktext text-xs font-semibold hover:border-amber-400 hover:text-amber-700 transition"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        <button
                          onClick={() =>
                            setConfirmDelete({
                              type: 'request',
                              id: reqId,
                              label: `Blood Request for "${req.patientName}" (${req.bloodGroup})`
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-600 hover:text-white transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: VERIFICATIONS */}
        {activeTab === 'verifications' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="font-editorial text-2xl font-bold text-darktext">Verification Submissions</h2>
              <div className="flex flex-wrap items-center gap-2">
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setVerifFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      verifFilter === f ? 'bg-burgundy text-white' : 'bg-offwhite border border-bordergrey text-subtext'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <input
                type="text"
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Optional administrative review note applied to next Approve / Reject..."
                className="w-full text-xs px-4 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
              />
            </div>

            {filteredQueue.length === 0 ? (
              <p className="text-xs text-subtext py-6 text-center">No verification records match this filter.</p>
            ) : (
              <div className="space-y-3">
                {filteredQueue.map((item) => (
                  <div
                    key={item._id || item.id}
                    className="p-4 rounded-2xl border border-bordergrey flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-darktext">{item.entityName}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.status === 'REJECTED'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="text-xs text-subtext mt-0.5">
                        {item.entityType} • {item.documentType} • {item.requestedBy}
                      </p>
                      {item.documentUrl && (
                        <button
                          type="button"
                          onClick={() => handleViewDocument(item.documentUrl)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-burgundy hover:underline mt-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {item.documentFileName || item.documentUrl}
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    {item.status === 'PENDING' ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleReview(item._id || item.id, 'APPROVED')}
                          className="px-4 py-1.5 rounded-full bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReview(item._id || item.id, 'REJECTED')}
                          className="px-4 py-1.5 rounded-full bg-neutralgrey text-darktext text-xs font-semibold hover:bg-bordergrey transition"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <div className="text-left sm:text-right text-xs text-subtext">
                        <p className="font-semibold text-darktext">
                          {item.status === 'APPROVED' ? 'Approved' : 'Rejected'}
                          {item.reviewedBy ? ` by ${item.reviewedBy}` : ''}
                        </p>
                        {item.reviewNotes && (
                          <p className="text-[11px] text-subtext mt-0.5">{item.reviewNotes}</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="font-editorial text-2xl font-bold text-darktext">Security & Governance Audit Trail</h2>
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter by action or actor..."
                className="text-xs px-4 py-2 rounded-full border border-bordergrey bg-offwhite focus:bg-white focus:outline-none focus:border-burgundy"
              />
            </div>
            {filteredLogs.length === 0 ? (
              <p className="text-xs text-subtext py-6 text-center">No audit events recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-bordergrey text-subtext uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Performed By</th>
                      <th className="py-3 px-4">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bordergrey/60 text-darktext">
                    {filteredLogs.map((log, i) => (
                      <tr key={i} className="hover:bg-offwhite/80">
                        <td className="py-3 px-4 text-subtext">{new Date(log.timestamp).toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-burgundy">{log.action}</td>
                        <td className="py-3 px-4">{log.performedByName}</td>
                        <td className="py-3 px-4">{log.targetEntity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 7: ADMIN PROFILE */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-bordergrey pb-4">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-darktext">Chief Administrator Profile</h2>
                  <p className="text-xs text-subtext">Manage your administrative identity and contact details.</p>
                </div>
                <span className="text-xs text-subtext">
                  Admin Email: <strong className="text-darktext">{user?.email}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    Administrator Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    Mobile Phone (E.164)
                  </label>
                  <input
                    type="tel"
                    placeholder="+919876543210"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    Command Region / City
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-xs font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg transition disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingProfile ? 'Saving Profile...' : 'Save Admin Profile'}</span>
                </button>
              </div>
            </form>

            <AccountSecurityPanel
              user={user}
              allowDelete={false}
              onSuccess={(msg) => setBanner({ type: 'success', text: msg })}
              onError={(msg) => setBanner({ type: 'error', text: msg })}
            />
          </div>
        )}

        {/* MODAL: Create New User */}
        {showCreateUser && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-bordergrey pb-3">
                <h3 className="font-editorial text-2xl font-bold text-darktext">Create New Account</h3>
                <button onClick={resetCreateUserModal} className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {createModalFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    createModalFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {createModalFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{createModalFeedback.text}</span>
                </div>
              )}
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={newUserForm.name}
                      onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                      placeholder="e.g. Amit Kumar"
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={newUserForm.email}
                      onChange={(e) => {
                        setNewUserForm({ ...newUserForm, email: e.target.value });
                        if (createOtpSentTo && e.target.value.trim().toLowerCase() !== createOtpSentTo) {
                          setCreateOtpSentTo('');
                          setCreateUserOtp('');
                        }
                      }}
                      placeholder="amitkumar@gmail.com"
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Role</label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey font-semibold"
                    >
                      <option value="donor">Donor</option>
                      <option value="recipient">Recipient</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  {newUserForm.role === 'donor' ? (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Blood Group</label>
                      <select
                        value={newUserForm.bloodGroup}
                        onChange={(e) => setNewUserForm({ ...newUserForm, bloodGroup: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey font-bold text-burgundy"
                      >
                        {BLOOD_GROUPS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">City</label>
                      <input
                        type="text"
                        required
                        value={newUserForm.city}
                        onChange={(e) => setNewUserForm({ ...newUserForm, city: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {newUserForm.role === 'donor' && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">City</label>
                      <input
                        type="text"
                        required
                        value={newUserForm.city}
                        onChange={(e) => setNewUserForm({ ...newUserForm, city: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                      />
                    </div>
                  )}
                  <div className={newUserForm.role !== 'donor' ? 'sm:col-span-2' : ''}>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Phone <span className="normal-case text-subtext font-normal">(+91 India)</span>
                    </label>
                    <div className="flex items-stretch rounded-xl border border-bordergrey bg-offwhite/50 focus-within:bg-white focus-within:border-burgundy overflow-hidden">
                      <div className="inline-flex items-center gap-1 px-3 bg-neutralgrey/80 border-r border-bordergrey text-xs font-bold text-darktext select-none shrink-0">
                        <Phone className="w-3.5 h-3.5 text-burgundy" />
                        <span>+91</span>
                      </div>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={newUserForm.phone}
                        onChange={(e) => {
                          let digits = e.target.value.replace(/\D/g, '');
                          if (digits.length > 10 && digits.startsWith('91')) {
                            digits = digits.slice(2);
                          }
                          setNewUserForm({ ...newUserForm, phone: digits.slice(0, 10) });
                        }}
                        placeholder="9876543210"
                        className="w-full text-sm px-3.5 py-2.5 bg-transparent focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    placeholder="e.g. Amitx1@123"
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                  />
                </div>

                {/* Email OTP Verification Section */}
                <div className="p-4 rounded-2xl bg-offwhite border border-bordergrey space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-darktext">
                        Email OTP Verification
                      </p>
                      <p className="text-[11px] text-subtext">
                        {createOtpSentTo
                          ? `Code sent to ${createOtpSentTo}`
                          : 'Send a 6-digit OTP to verify this email before creation.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSendCreateUserOtp}
                      disabled={sendingCreateOtp || createOtpCooldown > 0 || !newUserForm.email}
                      className="px-3.5 py-1.5 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition disabled:opacity-50 shrink-0"
                    >
                      {sendingCreateOtp
                        ? 'Sending...'
                        : createOtpCooldown > 0
                        ? `Resend (${createOtpCooldown}s)`
                        : createOtpSentTo
                        ? 'Resend OTP'
                        : 'Send OTP'}
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-subtext mb-1">
                      Enter 6-Digit Email OTP
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={createUserOtp}
                      onChange={(e) =>
                        setCreateUserOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="6-digit OTP (e.g. 482910)"
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-white font-mono tracking-widest focus:outline-none focus:border-burgundy"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-bordergrey">
                  <button type="button" onClick={resetCreateUserModal} className="px-5 py-2 rounded-full border border-bordergrey text-xs font-semibold">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="px-6 py-2 rounded-full bg-burgundy text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {creatingUser ? 'Verifying & Creating...' : 'Verify OTP & Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: Edit User */}
        {editingUser && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-bordergrey pb-3">
                <h3 className="font-editorial text-2xl font-bold text-darktext">Edit User Account</h3>
                <button onClick={() => setEditingUser(null)} className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSaveEditUser} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={editingUser.name || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Role</label>
                    <select
                      value={editingUser.role}
                      onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey font-semibold"
                    >
                      <option value="donor">Donor</option>
                      <option value="recipient">Recipient</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">City</label>
                    <input
                      type="text"
                      required
                      value={editingUser.city || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, city: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Phone (E.164)</label>
                    <input
                      type="tel"
                      value={editingUser.phone || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                </div>
                {editingUser.role === 'donor' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Blood Group</label>
                      <select
                        value={editingUser.bloodGroup || 'O+'}
                        onChange={(e) => setEditingUser({ ...editingUser, bloodGroup: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey font-bold text-burgundy"
                      >
                        {BLOOD_GROUPS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingUser.isAvailable)}
                          onChange={(e) => setEditingUser({ ...editingUser, isAvailable: e.target.checked })}
                          className="rounded text-burgundy"
                        />
                        <span>Available for SOS</span>
                      </label>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-4 pt-1 text-xs">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingUser.emailVerified)}
                      onChange={(e) => setEditingUser({ ...editingUser, emailVerified: e.target.checked })}
                      className="rounded text-burgundy"
                    />
                    <span>Email OTP Verified</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingUser.isVerified)}
                      onChange={(e) => setEditingUser({ ...editingUser, isVerified: e.target.checked })}
                      className="rounded text-burgundy"
                    />
                    <span>Medical ID Approved</span>
                  </label>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-bordergrey">
                  <button type="button" onClick={() => setEditingUser(null)} className="px-5 py-2 rounded-full border border-bordergrey text-xs font-semibold">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEditUser}
                    className="px-6 py-2 rounded-full bg-burgundy text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {savingEditUser ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: Record Verified Donation */}
        {donationTarget && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5">
              <div className="flex items-center justify-between border-b border-bordergrey pb-3">
                <h3 className="font-editorial text-xl font-bold text-darktext">Record Verified Donation</h3>
                <button onClick={() => setDonationTarget(null)} className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleRecordDonation} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Donor</label>
                  <select
                    required
                    value={donationForm.donorProfileId}
                    onChange={(e) => setDonationForm({ ...donationForm, donorProfileId: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                  >
                    {donorsList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.bloodGroup} • {d.city})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Medical Center</label>
                  <input
                    type="text"
                    required
                    value={donationForm.hospitalName}
                    onChange={(e) => setDonationForm({ ...donationForm, hospitalName: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">Units Donated</label>
                  <input
                    type="number"
                    min="1"
                    max="4"
                    value={donationForm.unitsDonated}
                    onChange={(e) => setDonationForm({ ...donationForm, unitsDonated: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-3 border-t border-bordergrey">
                  <button type="button" onClick={() => setDonationTarget(null)} className="px-5 py-2 rounded-full border border-bordergrey text-xs font-semibold">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={recordingDonation}
                    className="px-6 py-2 rounded-full bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {recordingDonation ? 'Recording...' : 'Confirm & Issue Certificate'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: Confirm Delete */}
        {confirmDelete && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5">
              <div className="flex items-center justify-between border-b border-bordergrey pb-3">
                <h3 className="font-editorial text-xl font-bold text-red-700">Confirm Deletion</h3>
                <button onClick={() => setConfirmDelete(null)} className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-subtext leading-relaxed">
                Are you sure you want to permanently delete <strong className="text-darktext">{confirmDelete.label}</strong>? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setConfirmDelete(null)} className="px-5 py-2 rounded-full border border-bordergrey text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingItem}
                  onClick={executeDelete}
                  className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition disabled:opacity-50"
                >
                  {deletingItem ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* User Inspector Modal */}
        {inspectedUser && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5">
              <div className="flex items-center justify-between border-b border-bordergrey pb-3">
                <h3 className="font-editorial text-xl font-bold text-darktext">User Profile Details</h3>
                <button onClick={() => setInspectedUser(null)} className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-bordergrey/60">
                  <span className="text-subtext">User ID</span>
                  <strong className="text-burgundy font-mono">{inspectedUser.id || inspectedUser._id}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-bordergrey/60">
                  <span className="text-subtext">Full Name</span>
                  <strong className="text-darktext">{inspectedUser.name}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-bordergrey/60">
                  <span className="text-subtext">Email</span>
                  <strong className="text-darktext">{inspectedUser.email}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-bordergrey/60">
                  <span className="text-subtext">Role</span>
                  <strong className="text-burgundy capitalize">{inspectedUser.role}</strong>
                </div>
                {inspectedUser.bloodGroup && (
                  <div className="flex justify-between py-2 border-b border-bordergrey/60">
                    <span className="text-subtext">Blood Group</span>
                    <strong className="text-burgundy">{inspectedUser.bloodGroup}</strong>
                  </div>
                )}
                <div className="flex justify-between py-2 border-b border-bordergrey/60">
                  <span className="text-subtext">City</span>
                  <strong className="text-darktext">{inspectedUser.city || '—'}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-bordergrey/60">
                  <span className="text-subtext">Phone</span>
                  <strong className="text-darktext">{inspectedUser.phone || 'Not provided'}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-bordergrey/60">
                  <span className="text-subtext">Email OTP</span>
                  <strong className={inspectedUser.emailVerified ? 'text-emerald-700' : 'text-amber-700'}>
                    {inspectedUser.emailVerified ? 'Verified' : 'Pending'}
                  </strong>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-subtext">Account Status</span>
                  <strong className={inspectedUser.status === 'suspended' ? 'text-red-600' : 'text-emerald-700'}>
                    {inspectedUser.status || 'active'}
                  </strong>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={() => setInspectedUser(null)} className="px-6 py-2 rounded-full bg-burgundy text-white text-xs font-semibold">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
