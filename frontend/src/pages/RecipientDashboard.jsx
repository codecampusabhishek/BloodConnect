import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Plus,
  ClipboardList,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  Droplet,
  Building2,
  Siren,
  Activity,
  UserCheck,
  Save,
  MapPin,
  Phone,
  Bell,
  Search
} from 'lucide-react';
import API, { SOCKET_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AccountSecurityPanel from '../components/AccountSecurityPanel';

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

export default function RecipientDashboard() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const prefillGroup = searchParams.get('bloodGroup');

  const [activeTab, setActiveTab] = useState(initialTab);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(Boolean(prefillGroup));
  const [banner, setBanner] = useState(null);
  const [selectedCompatGroup, setSelectedCompatGroup] = useState(prefillGroup || 'O+');
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    patientName: '',
    bloodGroup: prefillGroup || 'O+',
    unitsNeeded: 2,
    hospitalName: 'District Hospital & Blood Bank, Mathura',
    hospitalAddress: 'Govardhan Chauraha, Mathura',
    city: user?.city || 'Mathura',
    urgencyLevel: 'Urgent',
    requiredBy: new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 16),
    notes: 'Urgent scheduled transfusion'
  });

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
    if (tabParam && ['overview', 'compatibility', 'profile'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const changeTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId }, { replace: true });
  };

  const fetchMyRequests = async () => {
    try {
      const [reqRes, meRes] = await Promise.all([
        API.get('/requests/my-requests'),
        API.get('/auth/me')
      ]);
      if (reqRes.data?.requests) {
        setRequests(reqRes.data.requests);
      }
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
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRequests();
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token: localStorage.getItem('bloodconnect_token') || '' }
    });
    const uid = user?.id || user?._id;
    if (uid) socket.emit('register_user', uid);
    socket.emit('join_emergency_room');
    socket.on('donor_response_received', (payload) => {
      setBanner({
        type: 'success',
        text: `Live Update: Donor ${payload?.donorName || ''} accepted your request (ETA: ${payload?.etaMinutes || 30}m)!`
      });
      fetchMyRequests();
    });
    socket.on('request_status_updated', () => fetchMyRequests());
    return () => socket.disconnect();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setBanner(null);
    try {
      const payload = {
        ...formData,
        requiredBy: new Date(formData.requiredBy).toISOString()
      };
      const res = await API.post('/requests', payload);
      setShowModal(false);
      setFormData({ ...formData, patientName: '', notes: '' });
      setBanner({
        type: 'success',
        text: `Blood request created! Matched with ${res.data?.initialMatchesCount ?? 0} compatible donors.`
      });
      fetchMyRequests();
    } catch (e) {
      setBanner({ type: 'error', text: e.response?.data?.message || 'Failed to submit request.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (reqId, status) => {
    try {
      const res = await API.put(`/requests/${reqId}/close`, { status });
      setBanner({ type: 'success', text: res.data?.message || `Request marked as ${status}.` });
      fetchMyRequests();
    } catch (e) {
      setBanner({ type: 'error', text: e.response?.data?.message || 'Failed to update request status.' });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setBanner(null);
    try {
      const res = await API.put('/auth/profile', profileForm);
      if (res.data?.user) updateUser(res.data.user);
      setBanner({ type: 'success', text: res.data?.message || 'Recipient profile updated successfully.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (filter === 'ALL') return true;
    return String(r.status || '').toUpperCase() === filter;
  });

  const totalMatches = requests.reduce((acc, r) => acc + (r.matchedDonors?.length || 0), 0);
  const fulfilledCount = requests.filter((r) => r.status === 'Fulfilled').length;
  const activeCount = requests.filter((r) => !['Fulfilled', 'Cancelled'].includes(r.status)).length;
  const initials = (user?.name || 'RC')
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
              {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{banner.text}</span>
            </div>
            <button onClick={() => setBanner(null)} className="font-bold text-base leading-none">&times;</button>
          </div>
        )}

        {/* Top Recipient Profile & Navigation Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-burgundy to-burgundy-dark text-white flex flex-col items-center justify-center shrink-0 shadow-lg shadow-burgundy/20">
                <span className="font-editorial text-2xl sm:text-3xl font-bold">{initials}</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-darktext">{user?.name}</h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    Email Verified
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-burgundy/10 text-burgundy text-xs font-semibold">
                    Recipient Portal
                  </span>
                </div>
                <p className="text-xs text-subtext mt-1.5 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-burgundy" />
                    {user?.city || 'Not specified'}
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
                onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white text-xs font-semibold uppercase tracking-wider shadow-md shadow-burgundy/20 hover:shadow-lg transition"
              >
                <Plus className="w-4 h-4" />
                <span>New Blood Request</span>
              </button>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-burgundy/30 bg-burgundy/5 text-burgundy text-xs font-semibold uppercase tracking-wider hover:bg-burgundy hover:text-white transition"
              >
                <Siren className="w-4 h-4" />
                <span>Broadcast SOS</span>
              </Link>
            </div>
          </div>

          {/* Dashboard Tabs */}
          <div className="flex flex-wrap gap-1.5 pt-4 border-t border-bordergrey/80">
            {[
              { id: 'overview', label: `Requests & Matches (${requests.length})`, icon: Activity },
              { id: 'compatibility', label: 'RBC Compatibility Guide', icon: Droplet },
              { id: 'profile', label: 'My Profile & Settings', icon: UserCheck }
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

        {/* TAB 1: OVERVIEW & REQUEST PIPELINE */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Summary KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-5 rounded-2xl border border-bordergrey shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-editorial text-2xl font-bold text-darktext">{requests.length}</div>
                  <div className="text-xs text-subtext font-medium">Total Requests</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-bordergrey shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-editorial text-2xl font-bold text-darktext">{activeCount}</div>
                  <div className="text-xs text-subtext font-medium">Active Open Cases</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-bordergrey shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-editorial text-2xl font-bold text-darktext">{totalMatches}</div>
                  <div className="text-xs text-subtext font-medium">Matched Candidates</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-bordergrey shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-editorial text-2xl font-bold text-darktext">{fulfilledCount}</div>
                  <div className="text-xs text-subtext font-medium">Fulfilled</div>
                </div>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {['ALL', 'PENDING', 'MATCHING', 'ACCEPTED', 'FULFILLED', 'CANCELLED'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                    filter === tab
                      ? 'bg-burgundy text-white shadow-sm'
                      : 'bg-white border border-bordergrey text-subtext hover:text-darktext'
                  }`}
                >
                  {tab === 'ALL' ? 'All Requests' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            {/* Active Pipeline Cards */}
            <div className="space-y-6">
              {loading ? (
                <div className="bg-white p-12 rounded-3xl border border-bordergrey text-center text-xs text-subtext">
                  Loading your blood requests...
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl border border-bordergrey text-center space-y-3">
                  <Droplet className="w-10 h-10 text-burgundy/40 mx-auto" />
                  <h3 className="font-editorial text-xl font-bold text-darktext">No Blood Requests Found</h3>
                  <p className="text-xs text-subtext max-w-sm mx-auto">
                    Submit a new request above to begin automated compatibility matching against verified community donors.
                  </p>
                </div>
              ) : (
                filteredRequests.map((req) => {
                  const reqId = req._id || req.id;
                  const isClosed = ['Fulfilled', 'Cancelled'].includes(req.status);
                  return (
                    <div
                      key={reqId}
                      className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-bordergrey">
                        <div className="flex items-start gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center font-editorial text-2xl font-bold shrink-0">
                            {req.bloodGroup}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-lg font-bold text-darktext">{req.patientName}</h3>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  req.status === 'Fulfilled'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : req.status === 'Cancelled'
                                    ? 'bg-neutralgrey text-subtext'
                                    : 'bg-burgundy/10 text-burgundy'
                                }`}
                              >
                                {req.status}
                              </span>
                              {req.isEmergencySOS && (
                                <span className="px-2.5 py-0.5 rounded-full bg-burgundy text-white text-[10px] font-bold uppercase">
                                  SOS Broadcast
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-subtext mt-1 flex flex-wrap items-center gap-2">
                              <Building2 className="w-3.5 h-3.5" />
                              <span>
                                {req.hospitalName} ({req.city}) • Units Needed:{' '}
                                <strong className="text-darktext">{req.unitsNeeded}</strong>
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-2">
                          <div className="text-left md:text-right">
                            <span className="text-[11px] uppercase tracking-wider text-subtext font-semibold flex items-center md:justify-end gap-1">
                              <Clock className="w-3.5 h-3.5" /> Required By
                            </span>
                            <span className="text-xs font-semibold text-darktext">
                              {new Date(req.requiredBy).toLocaleString()}
                            </span>
                          </div>
                          {!isClosed && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                onClick={() => handleUpdateStatus(reqId, 'Fulfilled')}
                                className="px-3.5 py-1.5 rounded-full bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800 transition"
                              >
                                Mark Fulfilled
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(reqId, 'Cancelled')}
                                className="px-3.5 py-1.5 rounded-full border border-bordergrey text-subtext text-[11px] font-semibold hover:border-red-300 hover:text-red-600 transition"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {req.donorResponses && req.donorResponses.length > 0 && (
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                            Confirmed Donor Responses ({req.donorResponses.length})
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {req.donorResponses.map((resp, ri) => (
                              <div
                                key={ri}
                                className="bg-white px-3.5 py-2 rounded-xl border border-emerald-200 flex items-center justify-between text-xs"
                              >
                                <span className="font-semibold text-darktext">
                                  {resp.donorName} ({resp.bloodGroup})
                                </span>
                                <span className="font-bold text-emerald-700">
                                  {resp.status} • {resp.etaMinutes}m ETA
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Candidate Matches Breakdown */}
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-subtext mb-3">
                          Smart Matching Engine Candidates ({req.matchedDonors?.length || 0})
                        </h4>

                        {req.matchedDonors && req.matchedDonors.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {req.matchedDonors.slice(0, 4).map((m, idx) => (
                              <div key={idx} className="p-4 rounded-2xl bg-offwhite border border-bordergrey space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-sm text-darktext">
                                    {m.name} <span className="text-burgundy">({m.bloodGroup})</span>
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                    {m.score}% Match
                                  </span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-bordergrey overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-600 rounded-full"
                                    style={{ width: `${Math.min(100, m.score || 0)}%` }}
                                  />
                                </div>
                                <p className="text-[11px] text-subtext">~{m.distanceKm || 3} km away</p>
                                <ul className="text-[11px] text-subtext list-disc pl-4 space-y-0.5">
                                  {m.reasons?.map((r, ri) => (
                                    <li key={ri}>{r}</li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-subtext italic">Searching compatible donor pool...</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: RBC COMPATIBILITY & DONOR SHORTCUT */}
        {activeTab === 'compatibility' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6">
            <div className="border-b border-bordergrey pb-4">
              <h2 className="font-editorial text-2xl font-bold text-darktext">Clinical RBC Compatibility Guide</h2>
              <p className="text-xs text-subtext mt-1">
                Select the patient&apos;s blood group to see which voluntary donor groups are clinically compatible.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {BLOOD_GROUPS.map((bg) => (
                <button
                  key={bg}
                  onClick={() => setSelectedCompatGroup(bg)}
                  className={`px-5 py-2.5 rounded-full text-xs font-bold transition ${
                    selectedCompatGroup === bg
                      ? 'bg-burgundy text-white shadow-sm'
                      : 'bg-offwhite border border-bordergrey text-darktext hover:border-burgundy'
                  }`}
                >
                  Patient: {bg}
                </button>
              ))}
            </div>

            <div className="p-6 rounded-2xl bg-offwhite border border-bordergrey space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-wider font-semibold text-burgundy">
                    Compatible Donor Groups for {selectedCompatGroup}
                  </span>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {(RBC_COMPATIBILITY[selectedCompatGroup] || []).map((dg) => (
                      <span
                        key={dg}
                        className="px-4 py-2 rounded-xl bg-white border border-burgundy/30 font-editorial text-lg font-bold text-burgundy shadow-sm"
                      >
                        {dg}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/find-donors"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-bordergrey text-xs font-semibold text-darktext hover:border-burgundy"
                  >
                    <Search className="w-3.5 h-3.5 text-burgundy" />
                    <span>Browse Donor Directory</span>
                  </Link>
                  <button
                    onClick={() => {
                      setFormData({ ...formData, bloodGroup: selectedCompatGroup });
                      setShowModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Request {selectedCompatGroup} Blood</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: RECIPIENT PROFILE & SECURITY */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-bordergrey pb-4">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-darktext">Recipient Profile & Contact</h2>
                  <p className="text-xs text-subtext">
                    Keep your contact information updated so responding donors and hospitals can coordinate smoothly.
                  </p>
                </div>
                <span className="text-xs text-subtext">Verified Email: <strong className="text-darktext">{user?.email}</strong></span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              </div>

              <div className="p-5 rounded-2xl bg-offwhite border border-bordergrey space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-burgundy flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  <span>Notification Preferences</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-bordergrey cursor-pointer">
                    <span className="text-xs font-semibold text-darktext">Email Request Match Updates</span>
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
                    <span className="text-xs font-semibold text-darktext">Live SOS Response Alerts</span>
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
                  <span>{savingProfile ? 'Saving Profile...' : 'Save Recipient Profile'}</span>
                </button>
              </div>
            </form>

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

        {/* Modal: Create Request */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-bordergrey pb-4">
                <h3 className="font-editorial text-2xl font-bold text-darktext">Create Blood Request</h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                    Patient Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.patientName}
                    onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey focus:outline-none focus:border-burgundy"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Blood Group
                    </label>
                    <select
                      value={formData.bloodGroup}
                      onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                      className="w-full text-sm px-3 py-2.5 rounded-xl border border-bordergrey font-bold text-burgundy"
                    >
                      {BLOOD_GROUPS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Units
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={formData.unitsNeeded}
                      onChange={(e) => setFormData({ ...formData, unitsNeeded: e.target.value })}
                      className="w-full text-sm px-3 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Urgency
                    </label>
                    <select
                      value={formData.urgencyLevel}
                      onChange={(e) => setFormData({ ...formData, urgencyLevel: e.target.value })}
                      className="w-full text-sm px-3 py-2.5 rounded-xl border border-bordergrey font-semibold"
                    >
                      <option value="Urgent">Urgent</option>
                      <option value="Critical">Critical (SOS)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Hospital / Trauma Center
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.hospitalName}
                      onChange={(e) => setFormData({ ...formData, hospitalName: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                    Hospital Address / Ward
                  </label>
                  <input
                    type="text"
                    value={formData.hospitalAddress}
                    onChange={(e) => setFormData({ ...formData, hospitalAddress: e.target.value })}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Required By
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.requiredBy}
                      onChange={(e) => setFormData({ ...formData, requiredBy: e.target.value })}
                      className="w-full text-sm px-3 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Clinical Notes
                    </label>
                    <input
                      type="text"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Ward, surgery details..."
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-bordergrey">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 rounded-full border border-bordergrey text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold shadow hover:bg-burgundy-dark transition disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
