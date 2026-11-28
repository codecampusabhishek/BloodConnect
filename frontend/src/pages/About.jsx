import React from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse, ShieldCheck, Lock, Clock, Users, ArrowRight } from 'lucide-react';
import Reveal from '../components/Reveal';

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Verified Humanitarian Network',
    desc: 'Every member completes mandatory 6-digit Email OTP verification, while medical donor IDs undergo administrative review.'
  },
  {
    icon: Lock,
    title: 'Privacy-First Donor Discovery',
    desc: 'Exact home addresses and personal phone numbers are never exposed publicly—only approximate area and distance radius are shown.'
  },
  {
    icon: Clock,
    title: 'WHO 56-Day Recovery Standard',
    desc: 'Automated donation interval tracking safeguards donor health by enforcing clinically recommended recovery periods.'
  }
];

export default function About() {
  return (
    <div className="bg-offwhite">
      {/* Hero Banner */}
      <section className="bg-white border-b border-bordergrey py-16 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-burgundy-soft text-burgundy text-xs font-semibold uppercase tracking-widest">
            <HeartPulse className="w-3.5 h-3.5" />
            About BloodConnect
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-darktext tracking-tight">
            Connecting Voluntary Donors With Critical Care in Minutes.
          </h1>
          <p className="text-subtext text-base sm:text-lg max-w-3xl mx-auto leading-relaxed">
            BloodConnect is a humanitarian blood donation coordination platform built to unite verified donors, patients, and hospital trauma centers through transparent matching and real-time SOS alerts.
          </p>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={idx * 80} className="flex">
                <div className="w-full bg-white rounded-3xl p-7 border border-bordergrey shadow-sm space-y-4 card-hover">
                  <div className="w-11 h-11 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-editorial text-xl font-bold text-darktext">{item.title}</h2>
                  <p className="text-sm text-subtext leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* CTA Strip */}
        <div className="mt-12 bg-gradient-to-br from-burgundy to-burgundy-dark rounded-3xl p-8 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-white/80 font-semibold">
              <Users className="w-4 h-4" />
              <span>Join the Network</span>
            </div>
            <h3 className="font-editorial text-2xl sm:text-3xl font-bold">
              Ready to save lives in your city?
            </h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-burgundy text-xs font-bold uppercase tracking-wider hover:bg-neutralgrey transition"
            >
              <span>Become a Donor</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/30 text-white text-xs font-semibold uppercase tracking-wider hover:bg-white/10 transition"
            >
              <span>Explore Services</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}