import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Droplets,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Siren,
  Trophy,
  ArrowRight,
} from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import Reveal from '../components/Reveal';

const BADGE_CATALOG = [
  {
    id: 'first_drop',
    name: 'First Drop',
    tier: 'Starter Milestone',
    requirement: '1 completed donation',
    pointsEstimate: '+100 pts per unit',
    desc: 'Completed your first voluntary blood donation',
    icon: Droplets,
    accentClass: 'bg-red-50 text-burgundy border-red-200',
  },
  {
    id: 'bronze_lifesaver',
    name: 'Bronze Benefactor',
    tier: 'Bronze Tier',
    requirement: '3 completed donations',
    pointsEstimate: '300+ pts milestone',
    desc: 'Saved up to 9 lives with 3 voluntary donations',
    icon: HeartHandshake,
    accentClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    id: 'silver_guardian',
    name: 'Silver Guardian',
    tier: 'Silver Tier',
    requirement: '5 completed donations',
    pointsEstimate: '500+ pts milestone',
    desc: '5 voluntary donations milestone hero',
    icon: ShieldCheck,
    accentClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  {
    id: 'gold_champion',
    name: 'Gold Champion',
    tier: 'Gold Tier',
    requirement: '10 completed donations',
    pointsEstimate: '1,000+ pts milestone',
    desc: '10 voluntary donations milestone luminary',
    icon: Trophy,
    accentClass: 'bg-yellow-50 text-yellow-800 border-yellow-300',
  },
  {
    id: 'sos_hero',
    name: 'Emergency Hero',
    tier: 'Rapid Response Honor',
    requirement: '1 fulfilled Emergency SOS donation',
    pointsEstimate: '+100 pts per SOS unit',
    desc: 'Responded directly to an Emergency SOS broadcast',
    icon: Siren,
    accentClass: 'bg-rose-50 text-burgundy-dark border-rose-200',
  },
];

const Rewards = () => {
  const { user, donorProfile } = useAuth();
  const [topDonors, setTopDonors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    API.get('/donors/search?maxDistanceKm=100')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.donors) ? [...res.data.donors] : [];
        list.sort((a, b) => (b.rewardPoints || 0) - (a.rewardPoints || 0));
        setTopDonors(list.slice(0, 5));
      })
      .catch(() => {
        if (active) setTopDonors([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const earnedBadgeIds = new Set(
    Array.isArray(donorProfile?.badges) ? donorProfile.badges.map((b) => b.id) : []
  );

  return (
    <div className="min-h-screen bg-offwhite py-14 px-6">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-burgundy text-xs font-semibold uppercase tracking-widest mb-4">
            <Award className="w-3.5 h-3.5" />
            Rewards &amp; Gamification Guide
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-darktext tracking-tight mb-4">
            How BloodConnect Badges &amp; Points Work
          </h1>
          <p className="text-subtext text-base sm:text-lg leading-relaxed">
            Every fulfilled blood donation earns points and unlocks milestone badges automatically
            once the recipient marks the request as fulfilled.
          </p>
        </div>

        {/* Points Rule Summary */}
        <Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-bordergrey rounded-2xl p-6 shadow-sm card-hover">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-burgundy flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-subtext mb-1">
              Points Per Unit
            </p>
            <h2 className="font-editorial text-2xl text-darktext mb-2">+100 Points / Unit</h2>
            <p className="text-sm text-subtext leading-relaxed">
              Each donated unit awards 100 reward points directly to your donor profile when a
              donation record is completed.
            </p>
          </div>

          <div className="bg-white border border-bordergrey rounded-2xl p-6 shadow-sm card-hover">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-burgundy flex items-center justify-center mb-4">
              <Award className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-subtext mb-1">
              Automatic Unlocks
            </p>
            <h2 className="font-editorial text-2xl text-darktext mb-2">5 Official Badges</h2>
            <p className="text-sm text-subtext leading-relaxed">
              Badges unlock automatically based on your cumulative completed donations and direct
              Emergency SOS responses.
            </p>
          </div>

          <div className="bg-white border border-bordergrey rounded-2xl p-6 shadow-sm card-hover">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-burgundy flex items-center justify-center mb-4">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-subtext mb-1">
              Community Impact
            </p>
            <h2 className="font-editorial text-2xl text-darktext mb-2">Verified Recognition</h2>
            <p className="text-sm text-subtext leading-relaxed">
              Earned badges appear on your Donor Dashboard and contribute to your public Verified
              Donor Trust profile.
            </p>
          </div>
          </div>
        </Reveal>

        {/* Badge Catalog */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl text-darktext">
                Milestone &amp; Honor Badges
              </h2>
              <p className="text-sm text-subtext mt-1">
                Exact criteria required to unlock each BloodConnect donor badge.
              </p>
            </div>
            {user?.role === 'donor' && (
              <Link
                to="/donor/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-burgundy hover:text-burgundy-dark"
              >
                View My Earned Badges <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BADGE_CATALOG.map((badge, idx) => {
              const Icon = badge.icon;
              const isUnlocked = earnedBadgeIds.has(badge.id);

              return (
                <Reveal key={badge.id} delay={idx * 70} className="flex">
                  <div className="w-full bg-white border border-bordergrey rounded-2xl p-6 shadow-sm card-hover flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center ${badge.accentClass}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-neutralgrey text-darktext border border-bordergrey">
                        {badge.tier}
                      </span>
                    </div>

                    <h3 className="font-editorial text-xl text-darktext mb-1.5 flex items-center gap-2">
                      {badge.name}
                      {isUnlocked && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600 shrink-0"
                          title="Unlocked on your profile"
                        />
                      )}
                    </h3>
                    <p className="text-sm text-subtext leading-relaxed mb-5">{badge.desc}</p>
                  </div>

                  <div className="pt-4 border-t border-bordergrey space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-subtext font-medium">When Earned</span>
                      <span className="font-semibold text-darktext">{badge.requirement}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-subtext font-medium">Reward Value</span>
                      <span className="font-semibold text-burgundy">{badge.pointsEstimate}</span>
                    </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Top Badge Holders Preview */}
        <section className="bg-white border border-bordergrey rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-editorial text-2xl text-darktext">Top Community Badge Holders</h2>
              <p className="text-sm text-subtext mt-1">
                Active donors ranked by reward points across the BloodConnect network.
              </p>
            </div>
            <Link
              to="/donor-trust"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutralgrey hover:bg-bordergrey/60 text-xs font-semibold text-darktext transition-colors"
            >
              View Donor Trust Directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-subtext py-6 text-center">Loading donor rankings...</p>
          ) : topDonors.length === 0 ? (
            <p className="text-sm text-subtext py-6 text-center">
              No donor reward records available yet.
            </p>
          ) : (
            <div className="divide-y divide-bordergrey">
              {topDonors.map((donor, idx) => (
                <div
                  key={donor.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-4">
                    <span className="w-8 h-8 rounded-full bg-red-50 text-burgundy font-bold text-sm flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-darktext">{donor.name}</span>
                        <span className="px-2 py-0.5 rounded-md bg-red-50 text-burgundy text-xs font-bold">
                          {donor.bloodGroup}
                        </span>
                        {donor.isVerified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-subtext mt-0.5">
                        {donor.totalDonations || 0} donations &bull;{' '}
                        {Array.isArray(donor.badges) && donor.badges.length > 0
                          ? donor.badges.map((b) => b.name).join(', ')
                          : 'No badges unlocked yet'}
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-sm font-bold text-burgundy">
                      {donor.rewardPoints || 0} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bottom CTA */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          {!user ? (
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark transition-colors"
            >
              Join as Voluntary Donor <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              to="/find-donors"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark transition-colors"
            >
              Explore Matched Donors <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          <Link
            to="/donor-trust"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-bordergrey text-darktext text-sm font-semibold hover:border-burgundy/40 transition-colors"
          >
            Check Donor Trust Levels
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Rewards;
