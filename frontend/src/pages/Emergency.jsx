import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { CheckCircle2, AlertCircle, Siren, Clock, MapPin } from 'lucide-react';
import API, { SOCKET_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';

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

export default function Emergency() {
  const { user, donorProfile } = useAuth();
  const [requests, setRequests] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    patientName: '',
    bloodGroup: 'O-',
    unitsNeeded: 2,
    hospitalName: 'District Hospital & Blood Bank, Mathura',
    hospitalAddress: 'Govardhan Chauraha, Mathura',
    city: user?.city || 'Mathura',
    urgencyLevel: 'Critical',
    requiredBy: 'Immediate',
    notes: 'Urgent surgery triage'
  });
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);

  const fetchEmergencyRequests = async () => {
    try {
      const res = await API.get('/emergency/active');
      if (res.data && res.data.emergencyRequests) {
        setRequests(res.data.emergencyRequests);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchEmergencyRequests();
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token: localStorage.getItem('bloodconnect_token') || '' }
    });
    socket.emit('join_emergency_room');
    socket.on('new_emergency_sos', () => fetchEmergencyRequests());
    socket.on('donor_response_received', () => fetchEmergencyRequests());
    socket.on('request_status_updated', () => fetchEmergencyRequests());
    return () => socket.disconnect();
  }, []);

  const handleOpenBroadcast = () => {
    if (!user) {
      setBanner({
        type: 'error',
        text: 'Please sign in with an OTP-verified account to broadcast an emergency SOS alert.'
      });
      return;
    }
    if (!user.emailVerified) {
      setBanner({
        type: 'error',
        text: 'Please verify your email OTP first before dispatching an emergency SOS alert.'
      });
      return;
    }
    setShowModal(true);
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!user || !user.emailVerified) return;
    setLoading(true);
    setBanner(null);
    try {
      const res = await API.post('/emergency/broadcast', formData);
      setBanner({
        type: 'success',
        text: res.data.message || 'Emergency broadcast successfully dispatched!'
      });
      setShowModal(false);
      fetchEmergencyRequests();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || 'Error broadcasting emergency request.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDonorResponse = async (reqId, eta = 30) => {
    if (!user) {
      setBanner({ type: 'error', text: 'Please sign in as a donor to accept this emergency request.' });
      return;
    }
    if (!user.emailVerified) {
      setBanner({ type: 'error', text: 'Please complete email OTP verification before accepting SOS alerts.' });
      return;
    }
    try {
      const res = await API.post(`/requests/${reqId}/respond`, { etaMinutes: eta });
      if (res.data?.request) {
        setRequests((prev) => prev.map((r) => ((r._id || r.id) === reqId ? res.data.request : r)));
      }
      setBanner({
        type: 'success',
        text: `Thank you! Arrival ETA (${eta} minutes) has been dispatched to the requester.`
      });
      fetchEmergencyRequests();
    } catch (e) {
      setBanner({ type: 'error', text: e.response?.data?.message || 'Failed to submit response.' });
    }
  };

  const handleMarkFulfilled = async (reqId) => {
    try {
      await API.put(`/requests/${reqId}/close`, { status: 'Fulfilled' });
      setBanner({ type: 'success', text: 'Emergency SOS request marked as Fulfilled.' });
      fetchEmergencyRequests();
    } catch (e) {
      setBanner({ type: 'error', text: e.response?.data?.message || 'Failed to close request.' });
    }
  };

  return (
    <div className="min-h-screen bg-offwhite py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Urgent Header Banner */}
        <div className="bg-gradient-to-r from-burgundy to-[#7F1521] rounded-3xl p-8 sm:p-12 text-white shadow-xl mb-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
              Emergency Dispatch Command
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl font-bold tracking-tight">
              SOS Emergency Broadcast
            </h1>
            <p className="text-sm text-white/90 leading-relaxed font-normal">
              When trauma centers or intensive care patients face acute blood shortages, BloodConnect broadcasts sub-second emergency signals to compatible, eligible donors within geographic range.
            </p>
          </div>

          <div className="shrink-0 flex flex-col items-center gap-2">
            <button
              onClick={handleOpenBroadcast}
              className="px-8 py-4 rounded-full bg-white text-burgundy font-bold text-sm uppercase tracking-wider shadow-2xl hover:bg-neutralgrey transition transform hover:scale-105"
            >
              Broadcast SOS Request
            </button>
            {!user && (
              <Link to="/login" className="text-xs text-white/80 hover:text-white underline">
                Sign in to broadcast or respond
              </Link>
            )}
          </div>
        </div>

        {banner && (
          <div
            className={`mb-8 p-4 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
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

        {/* Active Emergency Broadcasts List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-bold text-darktext flex items-center gap-2">
              <Siren className="w-6 h-6 text-burgundy" />
              <span>Active Urgent & Critical Broadcasts</span>
            </h3>
            <span className="text-xs uppercase tracking-wider font-semibold text-burgundy">
              {requests.length} Live Alert{requests.length === 1 ? '' : 's'}
            </span>
          </div>

          {requests.length === 0 ? (
            <div className="p-12 bg-white rounded-2xl border border-bordergrey text-center text-subtext">
              No active emergency broadcasts at this moment. The network is stable.
            </div>
          ) : (
            requests.map((req) => {
              const currentUserId = user?.id || user?._id;
              const isOwnerOrAdmin =
                user && (String(req.requesterId) === String(currentUserId) || user.role === 'admin');
              const myResp = (req.donorResponses || []).find(
                (r) => String(r.donorId) === String(currentUserId)
              );
              const donorBloodGroup = donorProfile?.bloodGroup;
              const isCompatibleDonor = !donorBloodGroup || (RBC_COMPATIBILITY[req.bloodGroup] || [req.bloodGroup]).includes(donorBloodGroup);

              return (
                <div
                  key={req._id || req.id}
                  className="p-6 sm:p-8 bg-white rounded-2xl border-2 border-burgundy/20 hover:border-burgundy shadow-sm transition space-y-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-burgundy text-white flex flex-col items-center justify-center shrink-0 shadow-md">
                        <span className="font-editorial text-2xl font-bold">{req.bloodGroup}</span>
                        <span className="text-[10px] uppercase tracking-wider font-semibold">Needed</span>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-burgundy text-white text-[10px] font-bold uppercase tracking-wider">
                            {req.urgencyLevel}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                            {req.status}
                          </span>
                          <h4 className="text-lg font-bold text-darktext">{req.patientName}</h4>
                        </div>
                        <p className="text-xs text-subtext mt-1 flex flex-wrap items-center gap-2">
                          <strong className="text-darktext">{req.hospitalName}</strong>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-burgundy" />
                            {req.hospitalAddress || req.city}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end">
                      <span className="text-xs text-subtext">Units Needed</span>
                      <span className="text-2xl font-bold text-burgundy font-editorial">
                        {req.unitsFulfilled || 0} / {req.unitsNeeded} Units
                      </span>
                    </div>
                  </div>

                  {/* Donor Responses Real-Time Queue */}
                  <div className="p-4 rounded-xl bg-offwhite border border-bordergrey space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-darktext">
                      <span>Live Donor Responses ({req.donorResponses?.length || 0})</span>
                      <span className="text-emerald-700 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Socket.IO Connected
                      </span>
                    </div>

                    {req.donorResponses && req.donorResponses.length > 0 ? (
                      <div className="space-y-2">
                        {req.donorResponses.map((resp, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between text-xs p-2.5 bg-white rounded-lg border border-bordergrey"
                          >
                            <span className="font-semibold text-darktext">
                              Donor {resp.donorName} ({resp.bloodGroup})
                            </span>
                            <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              ETA: {resp.etaMinutes} minutes
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-subtext italic">
                        Awaiting nearby donor response confirmations... Compatible donors have been pinged.
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="text-xs text-subtext">
                      Posted by: <strong>{req.requesterName}</strong>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isOwnerOrAdmin && (
                        <button
                          onClick={() => handleMarkFulfilled(req._id || req.id)}
                          className="px-4 py-2 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-700 hover:text-white transition"
                        >
                          Mark Fulfilled
                        </button>
                      )}

                      {myResp ? (
                        <span className="px-4 py-2 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold">
                          ✓ Accepted • {myResp.etaMinutes}m ETA Confirmed
                        </span>
                      ) : (!user || (user.role === 'donor' && !isOwnerOrAdmin)) ? (
                        isCompatibleDonor ? (
                          <>
                            <span className="text-xs text-subtext font-medium mr-1">Can you donate?</span>
                            <button
                              onClick={() => handleDonorResponse(req._id || req.id, 20)}
                              className="px-4 py-2 rounded-full bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition"
                            >
                              I Can Arrive in 20m
                            </button>
                            <button
                              onClick={() => handleDonorResponse(req._id || req.id, 45)}
                              className="px-4 py-2 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition"
                            >
                              I Can Arrive in 45m
                            </button>
                          </>
                        ) : (
                          <span className="px-4 py-2 rounded-full bg-neutralgrey border border-bordergrey text-subtext text-xs font-semibold">
                            Incompatible ({donorBloodGroup} cannot donate to {req.bloodGroup})
                          </span>
                        )
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal: Broadcast Creation Workflow */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-bordergrey space-y-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-bordergrey pb-4">
                <div>
                  <span className="text-xs uppercase tracking-wider font-semibold text-burgundy">Urgent Triage</span>
                  <h3 className="font-editorial text-2xl font-bold text-darktext">Dispatch Emergency SOS</h3>
                </div>
                <button onClick={() => setShowModal(false)} className="text-2xl text-subtext hover:text-darktext">
                  &times;
                </button>
              </div>

              <form onSubmit={handleBroadcast} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                    Patient Name / Case ID
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.patientName}
                    onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                    placeholder="e.g. Ramesh Kumar (ICU Trauma)"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy"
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
                      className="w-full text-sm px-3 py-2.5 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy font-bold text-burgundy"
                    >
                      {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Units Needed
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={formData.unitsNeeded}
                      onChange={(e) => setFormData({ ...formData, unitsNeeded: e.target.value })}
                      className="w-full text-sm px-3 py-2.5 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Urgency
                    </label>
                    <select
                      value={formData.urgencyLevel}
                      onChange={(e) => setFormData({ ...formData, urgencyLevel: e.target.value })}
                      className="w-full text-sm px-3 py-2.5 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy font-semibold"
                    >
                      <option value="Critical">Critical</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                      Hospital / Medical Center
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.hospitalName}
                      onChange={(e) => setFormData({ ...formData, hospitalName: e.target.value })}
                      placeholder="e.g. AIIMS Trauma & Blood Center"
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy"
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
                      placeholder="e.g. Mathura"
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                    Specific Hospital Address / Wing
                  </label>
                  <input
                    type="text"
                    value={formData.hospitalAddress}
                    onChange={(e) => setFormData({ ...formData, hospitalAddress: e.target.value })}
                    placeholder="e.g. Ansari Nagar East, Ward 4 ICU"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy"
                  />
                </div>

                <div className="p-3 bg-burgundy/5 rounded-xl border border-burgundy/10 text-xs text-subtext leading-relaxed">
                  <strong>Broadcast Notice:</strong> Submitting will immediately alert matching registered donors in the area. Please verify that this request represents a legitimate clinical emergency.
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-bordergrey">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 rounded-full border border-bordergrey text-xs font-semibold uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 rounded-full bg-burgundy text-white text-xs font-semibold uppercase tracking-wider shadow hover:bg-burgundy-dark transition"
                  >
                    {loading ? 'Broadcasting...' : 'Confirm & Broadcast SOS'}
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
