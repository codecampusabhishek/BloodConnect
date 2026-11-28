import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

const BLOOD_GROUPS = ['ALL', 'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export default function FindDonors() {
  const { user } = useAuth();
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [maxDistance, setMaxDistance] = useState(100);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDonors = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedGroup !== 'ALL') params.append('bloodGroup', selectedGroup);
      if (availableOnly) params.append('availableOnly', 'true');
      if (verifiedOnly) params.append('verifiedOnly', 'true');
      params.append('maxDistanceKm', maxDistance);

      const res = await API.get(`/donors/search?${params.toString()}`);
      if (res.data && res.data.donors) {
        setDonors(res.data.donors);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, [selectedGroup, availableOnly, verifiedOnly, maxDistance]);

  const filteredDonors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return donors;
    return donors.filter((d) =>
      String(d.name || '').toLowerCase().includes(q) ||
      String(d.city || '').toLowerCase().includes(q) ||
      String(d.addressApprox || '').toLowerCase().includes(q)
    );
  }, [donors, searchQuery]);

  return (
    <div className="min-h-screen bg-offwhite py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <span className="text-xs uppercase tracking-widest font-semibold text-burgundy">Community Registry</span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-darktext tracking-tight mt-1">
            Find Voluntary Blood Donors
          </h1>
          <p className="text-sm text-subtext mt-1">
            Locate verified, clinically cleared donors in your medical region. Direct contact is secured through authorized requests.
          </p>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-white p-6 rounded-2xl border border-bordergrey shadow-sm mb-8 space-y-6">
          {/* Blood Group Pills */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-3">
              Select Blood Group
            </label>
            <div className="flex flex-wrap gap-2">
              {BLOOD_GROUPS.map(bg => (
                <button
                  key={bg}
                  onClick={() => setSelectedGroup(bg)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
                    selectedGroup === bg
                      ? 'bg-burgundy text-white shadow-sm'
                      : 'bg-neutralgrey text-darktext hover:bg-bordergrey'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-bordergrey">
            {/* Search by Name, City or Area */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                Name, City / Location
              </label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchDonors();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  placeholder="e.g. Sneha, Mathura, Vrindavan, Barsana"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full text-sm px-3.5 py-2 rounded-lg border border-bordergrey focus:outline-none focus:border-burgundy"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-3 py-2 bg-offwhite border border-bordergrey text-subtext text-xs font-semibold rounded-lg hover:text-darktext"
                  >
                    Clear
                  </button>
                )}
              </form>
            </div>

            {/* Distance Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                <span>Distance Radius</span>
                <span className="text-burgundy">{maxDistance} km</span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                value={maxDistance}
                onChange={e => setMaxDistance(e.target.value)}
                className="w-full accent-burgundy"
              />
            </div>

            {/* Toggles */}
            <div className="flex items-center gap-6 pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-darktext">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={e => setAvailableOnly(e.target.checked)}
                  className="rounded text-burgundy focus:ring-burgundy"
                />
                Available Only
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-darktext">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={e => setVerifiedOnly(e.target.checked)}
                  className="rounded text-burgundy focus:ring-burgundy"
                />
                Verified Only
              </label>
            </div>
          </div>
        </div>

        {/* Donor Cards List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2">
              <span className="text-xs uppercase tracking-wider text-subtext font-medium">
                Showing <strong className="text-darktext">{filteredDonors.length}</strong> verified voluntary candidates
              </span>
              <span className="text-xs text-subtext">Sorted by proximity</span>
            </div>

            {loading ? (
              <div className="bg-white p-12 rounded-2xl border border-bordergrey text-center text-subtext text-sm">
                Scanning humanitarian donor network...
              </div>
            ) : filteredDonors.length === 0 ? (
              <div className="bg-white p-12 rounded-2xl border border-bordergrey text-center space-y-3">
                <h3 className="font-editorial text-lg font-bold text-darktext">No Donors Matched Criteria</h3>
                <p className="text-xs text-subtext max-w-sm mx-auto">
                  Try expanding the distance radius or deselecting availability filters to find compatible community members.
                </p>
              </div>
            ) : (
              filteredDonors.map((d, idx) => (
                <div
                  key={d.id}
                  style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                  className="p-5 rounded-2xl bg-white border border-bordergrey shadow-sm card-hover hover:border-burgundy/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up"
                >
                  <div className="flex items-start gap-4">
                    {/* Blood Group Circle */}
                    <div className="w-14 h-14 rounded-full bg-burgundy/10 border border-burgundy/20 flex flex-col items-center justify-center shrink-0">
                      <span className="font-editorial text-lg font-bold text-burgundy">{d.bloodGroup}</span>
                      <span className="text-[9px] uppercase tracking-wider text-burgundy font-semibold">Group</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-darktext">{d.name}</h4>
                        {d.isVerified && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold flex items-center gap-1">
                            Verified
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${d.isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-neutralgrey text-subtext'}`}>
                          {d.isAvailable ? 'Available' : 'Away'}
                        </span>
                      </div>

                      <p className="text-xs text-subtext mt-1 flex items-center gap-2">
                        <span>{d.addressApprox}</span>
                        <span>•</span>
                        <span className="font-semibold text-darktext">{d.distanceKm} km away</span>
                      </p>

                      <div className="flex items-center gap-3 mt-2 text-[11px] text-subtext">
                        <span>{d.totalDonations} Donations</span>
                        <span>{d.responseRate}% Response Rate</span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-bordergrey">
                    <span className="text-[11px] text-subtext">Public profile approved</span>
                    <Link
                      to={user?.role === 'recipient' && user?.emailVerified ? `/recipient/dashboard?bloodGroup=${encodeURIComponent(d.bloodGroup)}` : '/emergency'}
                      className="px-4 py-2 rounded-full bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition"
                    >
                      Request Blood
                    </Link>
                  </div>
                </div>
              ))
            )}
        </div>
      </div>
    </div>
  );
}
