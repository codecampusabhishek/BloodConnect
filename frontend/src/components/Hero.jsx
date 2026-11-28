import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Droplet, Search, HeartPulse, Siren, CheckCircle2, Users, ArrowRight, ShieldCheck } from 'lucide-react';
import API from '../services/api';
import AnimatedCounter from './AnimatedCounter';

export default function Hero() {
  const [stats, setStats] = useState({
    donors: null,
    fulfilled: null,
    activeSOS: null
  });

  useEffect(() => {
    API.get('/public/stats')
      .then((res) => {
        if (res.data && res.data.stats) {
          const s = res.data.stats;
          setStats({
            donors: s.totalDonors ?? 0,
            fulfilled: s.fulfilledRequests ?? 0,
            activeSOS: s.activeSOS ?? 0
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section className="relative overflow-hidden pt-16 pb-20 bg-gradient-to-b from-white via-offwhite to-white border-b border-bordergrey/60">
      {/* Subtle Healthcare Ambient Glow */}
      <div className="absolute -top-24 left-1/2 w-[720px] h-[360px] bg-burgundy/5 rounded-full blur-3xl pointer-events-none animate-ambient-drift" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        {/* Eyebrow Pill */}
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-burgundy/10 border border-burgundy/15 text-burgundy text-xs font-semibold uppercase tracking-widest mb-7 animate-fade-up"
          style={{ animationDelay: '0ms' }}
        >
          <Droplet className="w-3.5 h-3.5 fill-burgundy animate-heartbeat" />
          <span>Verified Humanitarian Blood Network</span>
        </div>

        {/* Editorial Headline */}
        <h1
          className="font-editorial text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-darktext leading-[1.08] mb-6 animate-fade-up"
          style={{ animationDelay: '90ms' }}
        >
          Do Something Great.
          <br />
          <span className="bg-gradient-to-r from-burgundy to-burgundy-crimson bg-clip-text text-transparent">
            Help Save Lives.
          </span>
        </h1>

        <p
          className="max-w-2xl mx-auto text-base sm:text-lg text-subtext leading-relaxed mb-10 animate-fade-up"
          style={{ animationDelay: '180ms' }}
        >
          Connect with verified voluntary blood donors, respond to real-time hospital emergencies, and coordinate life-saving transfusions with clinical precision.
        </p>

        {/* Primary CTAs */}
        <div
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 animate-fade-up"
          style={{ animationDelay: '260ms' }}
        >
          <Link
            to="/find-donors"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-burgundy to-burgundy-dark text-white font-semibold text-sm shadow-lg shadow-burgundy/20 hover:shadow-xl btn-lift"
          >
            <Search className="w-4 h-4" />
            <span>Find a Donor</span>
          </Link>
          <Link
            to="/emergency"
            className="w-full sm:w-auto group inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white border border-bordergrey text-darktext font-semibold text-sm shadow-sm hover:border-burgundy hover:text-burgundy btn-lift"
          >
            <HeartPulse className="w-4 h-4 text-burgundy-crimson animate-heartbeat" />
            <span>Emergency SOS</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Live Database Impact Cards */}
        <div className="flex flex-wrap items-center justify-center gap-6 max-w-3xl mx-auto">
          <div
            className="w-48 h-48 sm:w-52 sm:h-52 rounded-full bg-white p-6 border border-bordergrey shadow-sm card-hover flex flex-col items-center justify-center text-center gap-2 animate-fade-up"
            style={{ animationDelay: '340ms' }}
          >
            <div className="w-11 h-11 rounded-full bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="font-editorial text-3xl font-bold text-darktext leading-none">
              <AnimatedCounter value={stats.donors} />
            </div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-subtext leading-tight">
              Registered<br />Donors
            </div>
          </div>

          <div
            className="w-48 h-48 sm:w-52 sm:h-52 rounded-full bg-gradient-to-br from-burgundy to-burgundy-dark text-white p-6 shadow-lg shadow-burgundy/20 card-hover flex flex-col items-center justify-center text-center gap-2 animate-fade-up"
            style={{ animationDelay: '430ms' }}
          >
            <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <div className="font-editorial text-3xl font-bold leading-none">
              <AnimatedCounter value={stats.fulfilled} />
            </div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-white/85 leading-tight">
              Fulfilled<br />Requests
            </div>
          </div>

          <div
            className="w-48 h-48 sm:w-52 sm:h-52 rounded-full bg-white p-6 border border-bordergrey shadow-sm card-hover flex flex-col items-center justify-center text-center gap-2 animate-fade-up"
            style={{ animationDelay: '520ms' }}
          >
            <div className="w-11 h-11 rounded-full bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
              <Siren className="w-5 h-5" />
            </div>
            <div className="font-editorial text-3xl font-bold text-darktext leading-none">
              <AnimatedCounter value={stats.activeSOS} />
            </div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-subtext leading-tight">
              Active SOS<br />Alerts
            </div>
          </div>
        </div>

        <div
          className="mt-8 inline-flex items-center gap-2 text-xs text-subtext px-4 py-1.5 bg-white rounded-full border border-bordergrey shadow-sm animate-fade-up"
          style={{ animationDelay: '600ms' }}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Live metrics from verified BloodConnect database records</span>
        </div>
      </div>
    </section>
  );
}
