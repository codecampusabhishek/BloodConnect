import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  ArrowRight,
} from 'lucide-react';
import API from '../services/api';
import Reveal from '../components/Reveal';

const BLOOD_GROUPS = ['ALL', 'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

const TRUST_LEVELS = [
  {
    name: 'Platinum Guardian',
    range: '85 - 100 pts',
    desc: 'Verified ID, consistent SOS responsiveness, and multiple completed donations.',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    barClass: 'bg-purple-600',
  },
  {
    name: 'Gold Trusted',
    range: '70 - 84 pts',
    desc: 'Verified donor identity with strong emergency response reliability.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
  },
  {
    name: 'Silver Verified',
    range: '50 - 69 pts',
    desc: 'Active verified or high-response donor building donation milestones.',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    barClass: 'bg-slate-600',
  },
  {
    name: 'Community Donor',
    range: '0 - 49 pts',
    desc: 'Registered voluntary donor currently building verification and donation history.',
    badgeClass: 'bg-neutralgrey text-subtext border-bordergrey',
    barClass: 'bg-burgundy-light',
  },
];

function computeTrustProfile(donor) {
  const verifiedScore = donor.isVerified ? 40 : 0;
  const responseRate = Math.min(100, Math.max(0, Number(donor.responseRate) || 0));
  const responseScore = Math.round((responseRate / 100) * 30);
  const donations = Math.max(0, Number(donor.totalDonations) || 0);
  const donationScore = Math.min(20, donations * 4);
  const badgeCount = Array.isArray(donor.badges) ? donor.badges.length : 0;
  const badgeScore = Math.min(10, badgeCount * 2);

  const score = Math.min(100, verifiedScore + responseScore + donationScore + badgeScore);

  let level = TRUST_LEVELS[3];
  if (score >= 85) level = TRUST_LEVELS[0];
  else if (score >= 70) level = TRUST_LEVELS[1];
  else if (score >= 50) level = TRUST_LEVELS[2];

  return {
    score,
    level,
    breakdown: {
      verifiedScore,
      responseScore,
      donationScore,
      badgeScore,
    },
  };
}

const DonorTrust = () => {
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bloodGroupFilter, setBloodGroupFilter] = useState('ALL');

  useEffect(() => {
    let active = true;
    API.get('/donors/search?maxDistanceKm=100')
      .then((res) => {
        if (!active) return;
        setDonors(Array.isArray(res.data?.donors) ? res.data.donors : []);
      })
      .catch(() => {
        if (active) setDonors([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const enrichedDonors = useMemo(() => {
    return donors
      .map((donor) => ({
        ...donor,
        trust: computeTrustProfile(donor),
      }))
      .filter((donor) => {
        if (bloodGroupFilter !== 'ALL' && donor.bloodGroup !== bloodGroupFilter) return false;
        return true;
      })
      .sort((a, b) => b.trust.score - a.trust.score || (b.totalDonations || 0) - (a.totalDonations || 0));
  }, [donors, bloodGroupFilter]);

  return (
    <div className="min-h-screen bg-offwhite py-14 px-6">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-burgundy text-xs font-semibold uppercase tracking-widest mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Donor Trust Directory
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-darktext tracking-tight mb-4">
            Donor Trust Levels &amp; Credibility Scores
          </h1>
          <p className="text-subtext text-base sm:text-lg leading-relaxed">
            Each donor&apos;s trust score (0–100) combines medical ID verification (40%), SOS response
            reliability (30%), completed donations (20%), and earned badges (10%).
          </p>
        </div>

        {/* Trust Level Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TRUST_LEVELS.map((tier, idx) => (
            <Reveal key={tier.name} delay={idx * 65} className="flex">
              <div className="w-full bg-white border border-bordergrey rounded-2xl p-5 shadow-sm card-hover">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${tier.badgeClass}`}
                  >
                    {tier.name}
                  </span>
                  <span className="text-xs font-bold text-darktext">{tier.range}</span>
                </div>
                <p className="text-xs text-subtext leading-relaxed">{tier.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white border border-bordergrey rounded-2xl p-5 shadow-sm flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold uppercase tracking-wider text-subtext mr-1">
            Blood Group:
          </span>
          {BLOOD_GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setBloodGroupFilter(group)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                bloodGroupFilter === group
                  ? 'bg-burgundy text-white'
                  : 'bg-neutralgrey text-darktext hover:bg-bordergrey/70'
              }`}
            >
              {group}
            </button>
          ))}
        </div>

        {/* Donor Trust List */}
        {loading ? (
          <div className="bg-white border border-bordergrey rounded-2xl p-12 text-center text-sm text-subtext">
            Loading verified donor trust profiles...
          </div>
        ) : enrichedDonors.length === 0 ? (
          <div className="bg-white border border-bordergrey rounded-2xl p-12 text-center">
            <p className="text-darktext font-semibold mb-1">No donors match this blood group</p>
            <p className="text-sm text-subtext">
              Try selecting ALL blood groups to view all available donors.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {enrichedDonors.map((donor, idx) => {
              const { score, level } = donor.trust;
              const badges = Array.isArray(donor.badges) ? donor.badges : [];

              return (
                <div
                  key={donor.id}
                  style={{ animationDelay: `${Math.min(idx * 50, 350)}ms` }}
                  className="bg-white border border-bordergrey rounded-2xl p-6 shadow-sm card-hover flex flex-col justify-between gap-5 animate-fade-up"
                >
                  <div>
                    {/* Top Row */}
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h2 className="font-editorial text-2xl text-darktext">{donor.name}</h2>
                          <span className="px-2.5 py-0.5 rounded-lg bg-red-50 border border-red-200 text-burgundy text-xs font-bold">
                            {donor.bloodGroup}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-subtext mt-1">
                          <MapPin className="w-3.5 h-3.5 text-burgundy shrink-0" />
                          <span>
                            {donor.addressApprox || donor.city || 'Mathura Region'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${level.badgeClass}`}
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          {level.name}
                        </span>
                        <p className="text-xs font-bold text-darktext mt-1.5">
                          Trust Score: {score}/100
                        </p>
                      </div>
                    </div>

                    {/* Trust Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-neutralgrey overflow-hidden mb-4">
                      <div
                        className={`h-full rounded-full transition-all ${level.barClass}`}
                        style={{ width: `${score}%` }}
                      />
                    </div>

                    {/* Status & Metrics */}
                    <div className="grid grid-cols-3 gap-3 text-center bg-offwhite border border-bordergrey rounded-xl p-3 mb-4">
                      <div>
                        <p className="text-[11px] text-subtext font-medium">Verification</p>
                        <p className="text-xs font-semibold mt-0.5 flex items-center justify-center gap-1">
                          {donor.isVerified ? (
                            <span className="text-emerald-700 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                            </span>
                          ) : (
                            <span className="text-amber-700 inline-flex items-center gap-1">
                              <ShieldAlert className="w-3.5 h-3.5" /> Pending
                            </span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-subtext font-medium">Response Rate</p>
                        <p className="text-xs font-bold text-darktext mt-0.5">
                          {donor.responseRate ?? 0}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-subtext font-medium">Donations</p>
                        <p className="text-xs font-bold text-darktext mt-0.5">
                          {donor.totalDonations ?? 0} ({donor.rewardPoints ?? 0} pts)
                        </p>
                      </div>
                    </div>

                    {/* Earned Badges */}
                    <div>
                      <p className="text-xs font-semibold text-subtext mb-2 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-burgundy" />
                        Earned Badges ({badges.length})
                      </p>
                      {badges.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {badges.map((badge) => (
                            <span
                              key={badge.id || badge.name}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-burgundy text-[11px] font-semibold"
                              title={badge.desc}
                            >
                              <Sparkles className="w-3 h-3" />
                              {badge.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-subtext italic">
                          No milestone badges unlocked yet.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Footer Availability */}
                  <div className="pt-3 border-t border-bordergrey flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold ${
                        donor.isAvailable ? 'text-emerald-700' : 'text-subtext'
                      }`}
                    >
                      {donor.isAvailable ? 'Available for Urgent Requests' : 'Currently Unavailable'}
                    </span>
                    <Link
                      to="/rewards"
                      className="text-burgundy font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      Badge Rules <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DonorTrust;
