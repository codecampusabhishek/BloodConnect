import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  HeartPulse,
  Award,
  ShieldCheck,
  MapPin,
  Clock,
  Siren,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  UserCheck,
  Activity,
  FileCheck2,
  Save,
  Droplet,
  X,
  Phone,
  Bell,
  Upload,
  FileText,
  ExternalLink
} from 'lucide-react';
import API, { SOCKET_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AccountSecurityPanel from '../components/AccountSecurityPanel';
import { openVerificationDocument } from '../utils/verificationDoc';

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
const RBC_COMPATIBILITY = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
};

export default function DonorDashboard() {
  const { user, donorProfile, setDonorProfile, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [history, setHistory] = useState([]);
  const [reminders, setReminders] = useState(null);
  const [verificationRecord, setVerificationRecord] = useState(null);
  const [nearbySOS, setNearbySOS] = useState([]);
  const [sosFilter, setSosFilter] = useState('ALL');
  const [etaSelection, setEtaSelection] = useState({});
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);
  const [selectedCert, setSelectedCert] = useState(null);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    bloodGroup: donorProfile?.bloodGroup || 'O+',
    addressApprox: donorProfile?.addressApprox || '',
    lastDonationDate: donorProfile?.lastDonationDate ? donorProfile.lastDonationDate.slice(0, 10) : '',
    isAvailable: donorProfile?.isAvailable ?? true,
    medicalClearance: {
      hemoglobin: donorProfile?.medicalClearance?.hemoglobin ?? 14.5,
      weightKg: donorProfile?.medicalClearance?.weightKg ?? 70,
      noRecentTattoos: donorProfile?.medicalClearance?.noRecentTattoos ?? true,
      noChronicIllness: donorProfile?.medicalClearance?.noChronicIllness ?? true
    },
    notificationPreferences: {
      email: user?.notificationPreferences?.email ?? true,
      emergencySOS: user?.notificationPreferences?.emergencySOS ?? true
    }
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [docForm, setDocForm] = useState({
    documentType: 'Government ID / Donor Card'
  });
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [submittingDoc, setSubmittingDoc] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['overview', 'sos', 'history', 'profile'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const changeTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId }, { replace: true });
  };

  const syncForm = (usr, prof) => {
    setProfileForm({
      name: usr?.name || '',
      phone: usr?.phone || '',
      city: usr?.city || '',
      bloodGroup: prof?.bloodGroup || 'O+',
      addressApprox: prof?.addressApprox || '',
      lastDonationDate: prof?.lastDonationDate ? String(prof.lastDonationDate).slice(0, 10) : '',
      isAvailable: prof?.isAvailable ?? true,
      medicalClearance: {
        hemoglobin: prof?.medicalClearance?.hemoglobin ?? 14.5,
        weightKg: prof?.medicalClearance?.weightKg ?? 70,
        noRecentTattoos: prof?.medicalClearance?.noRecentTattoos ?? true,
        noChronicIllness: prof?.medicalClearance?.noChronicIllness ?? true
      },
      notificationPreferences: {
        email: usr?.notificationPreferences?.email ?? true,
        emergencySOS: usr?.notificationPreferences?.emergencySOS ?? true
      }
    });
  };

  const fetchDonorData = async () => {
    try {
      const [histRes, reqRes, meRes] = await Promise.all([
        API.get('/donors/history'),
        API.get('/requests?activeOnly=true'),
        API.get('/auth/me')
      ]);
      if (histRes.data) {
        setHistory(histRes.data.history || []);
        setReminders(histRes.data.clinicalReminders || null);
        if (histRes.data.profile) setDonorProfile(histRes.data.profile);
        if (histRes.data.verificationRecord) setVerificationRecord(histRes.data.verificationRecord);
      }
      if (reqRes.data) {
        setNearbySOS(reqRes.data.requests || []);
      }
      if (meRes.data?.user) {
        updateUser(meRes.data.user);
        if (meRes.data.verificationRecord) setVerificationRecord(meRes.data.verificationRecord);
        syncForm(meRes.data.user, histRes.data?.profile || meRes.data.donorProfile || donorProfile);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonorData();
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token: localStorage.getItem('bloodconnect_token') || '' }
    });
    const uid = user?.id || user?._id;
    if (uid) socket.emit('register_user', uid);
    socket.emit('join_emergency_room');
    socket.on('new_blood_request', () => fetchDonorData());
    socket.on('new_emergency_sos', () => fetchDonorData());
    socket.on('direct_emergency_alert', () => fetchDonorData());
    socket.on('request_status_updated', () => fetchDonorData());
    return () => socket.disconnect();
  }, []);

  const handleToggleAvailability = async () => {
    try {
      const res = await API.post('/donors/availability');
      if (res.data && donorProfile) {
        setDonorProfile({ ...donorProfile, isAvailable: res.data.isAvailable });
        setProfileForm((prev) => ({ ...prev, isAvailable: res.data.isAvailable }));
        setBanner({ type: 'success', text: res.data.message });
      }
    } catch (e) {
      setBanner({ type: 'error', text: e.response?.data?.message || 'Failed to update availability.' });
    }
  };

  const handleRespond = async (reqId) => {
    const etaMinutes = Number(etaSelection[reqId] || 30);
    try {
      const res = await API.post(`/requests/${reqId}/respond`, { etaMinutes });
      if (res.data?.request) {
        setNearbySOS((prev) =>
          prev.map((item) => ((item._id || item.id) === reqId ? res.data.request : item))
        );
      }
      setBanner({ type: 'success', text: `Arrival ETA (${etaMinutes}m) dispatched to the requester.` });
      fetchDonorData();
    } catch (e) {
      setBanner({ type: 'error', text: e.response?.data?.message || 'Failed to submit response.' });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setBanner(null);
    try {
      const res = await API.put('/donors/profile', {
        ...profileForm,
        medicalClearance: {
          ...profileForm.medicalClearance,
          hemoglobin: Number(profileForm.medicalClearance.hemoglobin),
          weightKg: Number(profileForm.medicalClearance.weightKg)
        }
      });
      if (res.data?.user) updateUser(res.data.user);
      if (res.data?.profile) setDonorProfile(res.data.profile);
      setBanner({ type: 'success', text: res.data?.message || 'Donor profile updated successfully.' });
      fetchDonorData();
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to save donor profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePdfSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedPdf(null);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setBanner({ type: 'error', text: 'Please select a valid PDF (.pdf) file.' });
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBanner({ type: 'error', text: 'PDF file size must be 5 MB or less.' });
      e.target.value = '';
      return;
    }
    setBanner(null);
    setSelectedPdf(file);
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    if (!selectedPdf) {
      setBanner({ type: 'error', text: 'Please select your ID / medical document PDF first.' });
      return;
    }
    setSubmittingDoc(true);
    setBanner(null);
    try {
      const fileData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read the selected PDF file.'));
        reader.readAsDataURL(selectedPdf);
      });

      const res = await API.post('/verification/submit', {
        entityType: 'DONOR',
        documentType: docForm.documentType,
        fileName: selectedPdf.name,
        fileData
      });
      setVerificationRecord(res.data.record);
      setSelectedPdf(null);
      const inputEl = document.getElementById('donor-verification-pdf-input');
      if (inputEl) inputEl.value = '';
      setBanner({ type: 'success', text: res.data?.message || 'Verification PDF submitted for admin review.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || err.message || 'Failed to submit verification.' });
    } finally {
      setSubmittingDoc(false);
    }
  };

  const handleViewSubmittedPdf = async () => {
    try {
      await openVerificationDocument(verificationRecord?.documentUrl);
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Unable to open verification PDF.' });
    }
  };

  const p = donorProfile || {
    bloodGroup: '—',
    isAvailable: false,
    rewardPoints: 0,
    totalDonations: 0,
    badges: []
  };

  const daysUntilEligible = reminders?.daysUntilEligible || 0;
  const recoveryPct = daysUntilEligible > 0 ? Math.max(5, Math.round(((56 - daysUntilEligible) / 56) * 100)) : 100;

  const displayedSOS = nearbySOS.filter((req) => {
    if (sosFilter === 'COMPATIBLE') {
      const compat = RBC_COMPATIBILITY[req.bloodGroup] || [req.bloodGroup];
      return compat.includes(p.bloodGroup);
    }
    return true;
  });

  const currentUserId = user?.id || user?._id;
  const acceptedCount = nearbySOS.filter((req) =>
    (req.donorResponses || []).some((r) => String(r.donorId) === String(currentUserId))
  ).length;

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
              {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{banner.text}</span>
            </div>
            <button onClick={() => setBanner(null)} className="font-bold text-base leading-none">&times;</button>
          </div>
        )}

        {/* Top Donor Profile Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-burgundy to-burgundy-dark text-white flex flex-col items-center justify-center shrink-0 shadow-lg shadow-burgundy/20">
                <span className="font-editorial text-3xl font-bold">{p.bloodGroup}</span>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-white/80">Blood Group</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-darktext">{user?.name}</h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Email Verified
                  </span>
                  {user?.isVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                      Medical ID Approved
                    </span>
                  ) : (
                    <button
                      onClick={() => changeTab('profile')}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition"
                    >
                      {verificationRecord?.status === 'PENDING' ? 'ID Under Review' : 'Verify Medical ID'}
                    </button>
                  )}
                </div>
                <p className="text-xs text-subtext mt-1.5 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-burgundy" />
                    {user?.city} {p.addressApprox ? `• ${p.addressApprox}` : ''}
                  </span>
                  {user?.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-subtext" />
                      {user.phone}
                    </span>
                  )}
                  <span>
                    ID: <strong className="text-darktext font-mono">{String(currentUserId || '—')}</strong>
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 bg-offwhite p-3.5 rounded-2xl border border-bordergrey self-start lg:self-auto">
              <div className="pr-2">
                <span className="text-[10px] uppercase tracking-wider text-subtext font-semibold block">
                  SOS Dispatch Status
                </span>
                <span className={`text-xs font-bold flex items-center gap-1.5 mt-0.5 ${p.isAvailable ? 'text-emerald-700' : 'text-amber-600'}`}>
                  <span className={`w-2 h-2 rounded-full ${p.isAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                  {p.isAvailable ? 'AVAILABLE FOR SOS' : 'RESTING / AWAY'}
                </span>
              </div>
              <button
                onClick={handleToggleAvailability}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition shadow-sm ${
                  p.isAvailable
                    ? 'bg-white border border-bordergrey text-darktext hover:bg-neutralgrey'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
                }`}
              >
                {p.isAvailable ? 'Set Away' : 'Go Available'}
              </button>
              <Link
                to="/emergency"
                className="px-4 py-2 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition shadow-sm"
              >
                SOS Console
              </Link>
            </div>
          </div>

          {/* Dashboard Tabs */}
          <div className="flex flex-wrap gap-1.5 pt-4 border-t border-bordergrey/80">
            {[
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'sos', label: `SOS Alerts (${nearbySOS.length})`, icon: Siren },
              { id: 'history', label: `Donation History (${history.length})`, icon: Calendar },
              { id: 'profile', label: 'My Profile & Verification', icon: UserCheck }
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
              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-burgundy">WHO 56-Day Interval</span>
                  <Clock className="w-4 h-4 text-burgundy" />
                </div>
                <div className="font-editorial text-3xl font-bold text-darktext">
                  {daysUntilEligible > 0 ? `${daysUntilEligible} Days` : 'Eligible Today'}
                </div>
                <div className="w-full h-1.5 rounded-full bg-neutralgrey overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${recoveryPct}%` }} />
                </div>
                <p className="text-[11px] text-subtext">
                  {reminders?.isEligibleToday !== false
                    ? 'Cleared for voluntary whole-blood donation.'
                    : `${56 - daysUntilEligible}/56 recovery days completed.`}
                </p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-burgundy">Impact & Donations</span>
                  <HeartPulse className="w-4 h-4 text-burgundy" />
                </div>
                <div className="font-editorial text-3xl font-bold text-darktext">
                  {p.totalDonations || 0} <span className="text-sm font-sans font-semibold text-subtext">donations</span>
                </div>
                <p className="text-[11px] text-subtext">
                  Estimated <strong className="text-darktext">{(p.totalDonations || 0) * 3} lives</strong> supported •{' '}
                  <strong className="text-burgundy">{p.rewardPoints || 0} pts</strong>
                </p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-burgundy">Active SOS Responses</span>
                  <Siren className="w-4 h-4 text-burgundy-crimson" />
                </div>
                <div className="font-editorial text-3xl font-bold text-darktext">
                  {acceptedCount} <span className="text-sm font-sans font-semibold text-subtext">/ {nearbySOS.length} live</span>
                </div>
                <button
                  onClick={() => changeTab('sos')}
                  className="text-[11px] font-semibold text-burgundy hover:underline"
                >
                  Open Live SOS Queue &rarr;
                </button>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm card-hover space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-burgundy">Honors & Badges</span>
                  <Award className="w-4 h-4 text-burgundy" />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {p.badges && p.badges.length > 0 ? (
                    p.badges.slice(0, 3).map((b, i) => (
                      <div
                        key={i}
                        title={b.desc || b.name}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-burgundy/10 text-burgundy text-[11px] font-semibold"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{b.name}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-subtext">Complete your first donation to unlock badges.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Active SOS Preview */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-bordergrey pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center">
                    <Siren className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-editorial text-2xl font-bold text-darktext">Priority SOS Queue</h2>
                    <p className="text-xs text-subtext">Respond immediately to urgent patient needs</p>
                  </div>
                </div>
                <button
                  onClick={() => changeTab('sos')}
                  className="text-xs font-semibold text-burgundy hover:underline self-start sm:self-auto"
                >
                  View All Alerts ({nearbySOS.length}) &rarr;
                </button>
              </div>

              {loading ? (
                <p className="text-xs text-subtext py-6 text-center">Loading emergency queue...</p>
              ) : nearbySOS.length === 0 ? (
                <p className="text-xs text-subtext py-6 text-center">No active emergency broadcasts at the moment.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {nearbySOS.slice(0, 4).map((req) => {
                    const reqId = req._id || req.id;
                    const myResponse = (req.donorResponses || []).find(
                      (r) => String(r.donorId) === String(currentUserId)
                    );
                    const isAccepted = Boolean(myResponse);
                    const isCompatible = (RBC_COMPATIBILITY[req.bloodGroup] || [req.bloodGroup]).includes(p.bloodGroup);
                    return (
                      <div
                        key={reqId}
                        className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition ${
                          isAccepted
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-burgundy/20 bg-burgundy/[0.03]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full bg-burgundy text-white text-[10px] font-bold uppercase">
                                {req.urgencyLevel}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  req.status === 'Accepted'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {req.status || 'Pending'}
                              </span>
                            </div>
                            <span className="font-editorial text-xl font-bold text-burgundy">{req.bloodGroup}</span>
                          </div>
                          <h3 className="text-sm font-bold text-darktext">{req.patientName}</h3>
                          <p className="text-xs text-subtext">
                            {req.hospitalName} ({req.city}) • Units Needed: <strong className="text-darktext">{req.unitsNeeded}</strong>
                          </p>
                        </div>

                        {isAccepted ? (
                          <div className="w-full py-2.5 px-4 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Accepted • {myResponse.etaMinutes}m ETA Dispatched</span>
                          </div>
                        ) : !isCompatible ? (
                          <div className="w-full py-2.5 px-4 rounded-full bg-neutralgrey border border-bordergrey text-subtext text-xs font-semibold text-center">
                            Incompatible ({p.bloodGroup} cannot donate to {req.bloodGroup})
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              value={etaSelection[reqId] || 30}
                              onChange={(e) => setEtaSelection({ ...etaSelection, [reqId]: e.target.value })}
                              className="text-xs px-3 py-2.5 rounded-full border border-bordergrey bg-white font-semibold"
                              aria-label="Select arrival ETA"
                            >
                              <option value={15}>15m ETA</option>
                              <option value={30}>30m ETA</option>
                              <option value={45}>45m ETA</option>
                              <option value={60}>60m ETA</option>
                            </select>
                            <button
                              onClick={() => handleRespond(reqId)}
                              className="flex-1 py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition shadow-sm"
                            >
                              Accept & Dispatch ETA
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: FULL SOS ALERTS */}
        {activeTab === 'sos' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-bordergrey pb-4">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-darktext">Live Emergency SOS Feed</h2>
                <p className="text-xs text-subtext">Real-time Socket.IO emergency broadcasts matched against RBC compatibility.</p>
              </div>
              <div className="flex items-center gap-2">
                {[
                  { id: 'ALL', label: `All Alerts (${nearbySOS.length})` },
                  { id: 'COMPATIBLE', label: `Compatible for ${p.bloodGroup}` }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSosFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      sosFilter === f.id
                        ? 'bg-burgundy text-white'
                        : 'bg-offwhite border border-bordergrey text-subtext hover:text-darktext'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {displayedSOS.length === 0 ? (
              <p className="text-xs text-subtext py-8 text-center">No matching active SOS requests right now.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedSOS.map((req) => {
                  const reqId = req._id || req.id;
                  const myResponse = (req.donorResponses || []).find(
                    (r) => String(r.donorId) === String(currentUserId)
                  );
                  const isCompatible = (RBC_COMPATIBILITY[req.bloodGroup] || []).includes(p.bloodGroup);
                  return (
                    <div
                      key={reqId}
                      className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${
                        myResponse ? 'border-emerald-200 bg-emerald-50/40' : 'border-bordergrey bg-offwhite/50'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-burgundy text-white text-[10px] font-bold uppercase">
                              {req.urgencyLevel}
                            </span>
                            {isCompatible && (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                RBC Compatible
                              </span>
                            )}
                          </div>
                          <span className="font-editorial text-2xl font-bold text-burgundy">{req.bloodGroup}</span>
                        </div>
                        <h3 className="text-base font-bold text-darktext">{req.patientName}</h3>
                        <p className="text-xs text-subtext">
                          <strong>{req.hospitalName}</strong> • {req.hospitalAddress || req.city}
                        </p>
                        {req.notes && <p className="text-xs text-subtext italic">“{req.notes}”</p>}
                        <p className="text-[11px] text-subtext">
                          Units Needed: <strong className="text-darktext">{req.unitsNeeded}</strong> • Responded:{' '}
                          <strong className="text-darktext">{req.donorResponses?.length || 0}</strong>
                        </p>
                      </div>

                      {myResponse ? (
                        <div className="w-full py-2.5 px-4 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Accepted • {myResponse.etaMinutes}m ETA Confirmed</span>
                        </div>
                      ) : !isCompatible ? (
                        <div className="w-full py-2.5 px-4 rounded-full bg-neutralgrey border border-bordergrey text-subtext text-xs font-semibold text-center">
                          Incompatible ({p.bloodGroup} cannot donate to {req.bloodGroup})
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <select
                            value={etaSelection[reqId] || 30}
                            onChange={(e) => setEtaSelection({ ...etaSelection, [reqId]: e.target.value })}
                            className="text-xs px-3 py-2.5 rounded-full border border-bordergrey bg-white font-semibold"
                          >
                            <option value={15}>15m ETA</option>
                            <option value={30}>30m ETA</option>
                            <option value={45}>45m ETA</option>
                            <option value={60}>60m ETA</option>
                          </select>
                          <button
                            onClick={() => handleRespond(reqId)}
                            className="flex-1 py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition"
                          >
                            Accept SOS
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DONATION HISTORY */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-bordergrey pb-4">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-burgundy" />
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-darktext">Donation History Ledger</h2>
                  <p className="text-xs text-subtext">Official record of your verified voluntary donations & certificates</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-burgundy">{history.length} Record(s)</span>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-subtext py-8 text-center">No recorded donations yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-bordergrey text-subtext uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Medical Center</th>
                      <th className="py-3 px-4">Blood Group</th>
                      <th className="py-3 px-4">Units</th>
                      <th className="py-3 px-4">Certificate</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bordergrey/60 text-darktext">
                    {history.map((h, i) => (
                      <tr key={i} className="hover:bg-offwhite/80 transition">
                        <td className="py-3 px-4">{new Date(h.donationDate).toLocaleDateString()}</td>
                        <td className="py-3 px-4 font-semibold">{h.hospitalName}</td>
                        <td className="py-3 px-4 text-burgundy font-bold">{h.bloodGroup}</td>
                        <td className="py-3 px-4">{h.unitsDonated} u</td>
                        <td className="py-3 px-4 font-mono text-[11px]">{h.certificateNumber || 'BC-VERIFIED'}</td>
                        <td className="py-3 px-4">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[10px]">
                            {h.verificationStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedCert(h)}
                            className="px-3 py-1 rounded-full border border-bordergrey hover:border-burgundy hover:text-burgundy font-semibold transition"
                          >
                            View Certificate
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PROFILE, CLINICAL CLEARANCE & VERIFICATION */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-bordergrey pb-4">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-darktext">Donor Profile & Clinical Eligibility</h2>
                  <p className="text-xs text-subtext">
                    Keep your blood group, contact details, and health readiness accurate for SOS matching.
                  </p>
                </div>
                <span className="text-xs text-subtext">Account Email: <strong className="text-darktext">{user?.email}</strong></span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    Full Name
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
                    Blood Group
                  </label>
                  <div className="relative">
                    <Droplet className="w-4 h-4 text-burgundy absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={profileForm.bloodGroup}
                      onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
                      className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white font-bold text-burgundy focus:outline-none focus:border-burgundy"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    City / Region
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    Approximate Neighborhood
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Connaught Place, Central Area"
                    value={profileForm.addressApprox}
                    onChange={(e) => setProfileForm({ ...profileForm, addressApprox: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                    Last Donation Date
                  </label>
                  <input
                    type="date"
                    value={profileForm.lastDonationDate}
                    onChange={(e) => setProfileForm({ ...profileForm, lastDonationDate: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
                  />
                </div>
              </div>

              {/* Clinical Clearance & Preferences */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-bordergrey">
                <div className="p-5 rounded-2xl bg-offwhite border border-bordergrey space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-burgundy">
                    Medical Self-Clearance Metrics
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-subtext mb-1">Hemoglobin (g/dL)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="8"
                        max="20"
                        value={profileForm.medicalClearance.hemoglobin}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            medicalClearance: { ...profileForm.medicalClearance, hemoglobin: e.target.value }
                          })
                        }
                        className="w-full text-sm px-3 py-2 rounded-xl border border-bordergrey bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-subtext mb-1">Weight (kg)</label>
                      <input
                        type="number"
                        min="35"
                        max="200"
                        value={profileForm.medicalClearance.weightKg}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            medicalClearance: { ...profileForm.medicalClearance, weightKg: e.target.value }
                          })
                        }
                        className="w-full text-sm px-3 py-2 rounded-xl border border-bordergrey bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-darktext">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={profileForm.medicalClearance.noRecentTattoos}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            medicalClearance: { ...profileForm.medicalClearance, noRecentTattoos: e.target.checked }
                          })
                        }
                        className="rounded text-burgundy focus:ring-burgundy"
                      />
                      <span>No recent tattoos (6 mo)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={profileForm.medicalClearance.noChronicIllness}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            medicalClearance: { ...profileForm.medicalClearance, noChronicIllness: e.target.checked }
                          })
                        }
                        className="rounded text-burgundy focus:ring-burgundy"
                      />
                      <span>No chronic illness</span>
                    </label>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-offwhite border border-bordergrey space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-burgundy flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5" />
                    <span>Alert & Availability Preferences</span>
                  </h3>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-bordergrey cursor-pointer">
                    <span className="text-xs font-semibold text-darktext">Available for Emergency SOS Dispatch</span>
                    <input
                      type="checkbox"
                      checked={profileForm.isAvailable}
                      onChange={(e) => setProfileForm({ ...profileForm, isAvailable: e.target.checked })}
                      className="rounded text-burgundy focus:ring-burgundy"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-bordergrey cursor-pointer">
                    <span className="text-xs font-semibold text-darktext">Receive Email Notifications</span>
                    <input
                      type="checkbox"
                      checked={profileForm.notificationPreferences.email}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          notificationPreferences: { ...profileForm.notificationPreferences, email: e.target.checked }
                        })
                      }
                      className="rounded text-burgundy focus:ring-burgundy"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-bordergrey cursor-pointer">
                    <span className="text-xs font-semibold text-darktext">Receive Nearby SOS Broadcasts</span>
                    <input
                      type="checkbox"
                      checked={profileForm.notificationPreferences.emergencySOS}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          notificationPreferences: {
                            ...profileForm.notificationPreferences,
                            emergencySOS: e.target.checked
                          }
                        })
                      }
                      className="rounded text-burgundy focus:ring-burgundy"
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-xs font-semibold shadow-md shadow-burgundy/20 hover:shadow-lg transition disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingProfile ? 'Saving Profile...' : 'Save Donor Profile'}</span>
                </button>
              </div>
            </form>

            {/* Medical ID Document Verification Submission */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-bordergrey pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center">
                    <FileCheck2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-editorial text-xl font-bold text-darktext">Medical & Identity Verification</h3>
                    <p className="text-xs text-subtext">Submit your donor card or blood group lab report for Admin approval.</p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
                    user?.isVerified
                      ? 'bg-emerald-50 text-emerald-700'
                      : verificationRecord?.status === 'PENDING'
                      ? 'bg-amber-50 text-amber-800'
                      : verificationRecord?.status === 'REJECTED'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-neutralgrey text-subtext'
                  }`}
                >
                  {user?.isVerified
                    ? 'Approved & Verified'
                    : verificationRecord
                    ? `Submission: ${verificationRecord.status}`
                    : 'Not Yet Submitted'}
                </span>
              </div>

              {verificationRecord?.documentUrl && (
                <div className="p-3.5 rounded-2xl bg-offwhite border border-bordergrey flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs text-darktext">
                    <FileText className="w-4 h-4 text-burgundy shrink-0" />
                    <div>
                      <p className="font-semibold">
                        {verificationRecord.documentFileName || verificationRecord.documentType}
                      </p>
                      <p className="text-subtext text-[11px]">
                        Status: {verificationRecord.status}
                        {verificationRecord.reviewNotes ? ` • Note: ${verificationRecord.reviewNotes}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleViewSubmittedPdf}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-bordergrey text-xs font-semibold text-burgundy hover:border-burgundy transition self-start sm:self-auto"
                  >
                    View PDF <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {!user?.isVerified && (
                <form onSubmit={handleSubmitVerification} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                      Document Type
                    </label>
                    <select
                      value={docForm.documentType}
                      onChange={(e) => setDocForm({ ...docForm, documentType: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white"
                    >
                      <option value="Government ID / Donor Card">Government ID / Donor Card</option>
                      <option value="Official Blood Group Lab Report">Official Blood Group Lab Report</option>
                      <option value="Hospital Volunteer Certificate">Hospital Volunteer Certificate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
                      Upload ID PDF (Max 5 MB)
                    </label>
                    <label
                      htmlFor="donor-verification-pdf-input"
                      className="flex items-center gap-2.5 w-full text-sm px-3.5 py-2.5 rounded-xl border border-dashed border-burgundy/40 bg-offwhite/50 hover:bg-white cursor-pointer transition"
                    >
                      <Upload className="w-4 h-4 text-burgundy shrink-0" />
                      <span className="truncate text-xs font-medium text-darktext">
                        {selectedPdf
                          ? `${selectedPdf.name} (${(selectedPdf.size / 1024).toFixed(0)} KB)`
                          : 'Choose PDF file (.pdf)'}
                      </span>
                      <input
                        id="donor-verification-pdf-input"
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handlePdfSelect}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingDoc || !selectedPdf}
                    className="px-6 py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition disabled:opacity-50"
                  >
                    {submittingDoc ? 'Uploading PDF...' : 'Upload & Submit for Review'}
                  </button>
                </form>
              )}
            </div>

            <AccountSecurityPanel
              user={user}
              onLogout={() => {
                logout();
                navigate('/', { replace: true });
              }}
              onSuccess={(msg) => setBanner({ type: 'success', text: msg })}
              onError={(msg) => setBanner({ type: 'error', text: msg })}
            />
          </div>
        )}

        {/* Donation Certificate Modal */}
        {selectedCert && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border-2 border-burgundy/30 space-y-6">
              <div className="flex items-center justify-between border-b border-bordergrey pb-4">
                <div className="flex items-center gap-2 text-burgundy">
                  <Award className="w-6 h-6" />
                  <span className="text-xs font-bold uppercase tracking-widest">Official Recognition</span>
                </div>
                <button
                  onClick={() => setSelectedCert(null)}
                  className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-center space-y-3 py-2">
                <h3 className="font-editorial text-3xl font-bold text-darktext">Certificate of Appreciation</h3>
                <p className="text-xs text-subtext">Presented with gratitude by BloodConnect Humanitarian Network to</p>
                <div className="font-editorial text-2xl font-bold text-burgundy">{user?.name}</div>
                <p className="text-xs text-subtext leading-relaxed">
                  For generously donating <strong>{selectedCert.unitsDonated} unit(s)</strong> of{' '}
                  <strong className="text-burgundy">{selectedCert.bloodGroup}</strong> blood at{' '}
                  <strong className="text-darktext">{selectedCert.hospitalName}</strong> on{' '}
                  {new Date(selectedCert.donationDate).toLocaleDateString()}.
                </p>
                <div className="pt-3 inline-block px-4 py-1.5 rounded-full bg-offwhite border border-bordergrey font-mono text-xs text-darktext">
                  Certificate ID: {selectedCert.certificateNumber || 'BC-VERIFIED'}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-bordergrey">
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2 rounded-full border border-bordergrey text-xs font-semibold hover:border-burgundy"
                >
                  Print Certificate
                </button>
                <button
                  onClick={() => setSelectedCert(null)}
                  className="px-5 py-2 rounded-full bg-burgundy text-white text-xs font-semibold"
                >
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
