import React from 'react';
import { Link } from 'react-router-dom';
import { BellRing, ArrowRight, Search, ShieldAlert } from 'lucide-react';
import Hero from '../components/Hero';
import CountdownBanner from '../components/CountdownBanner';
import FeatureGrid from '../components/FeatureGrid';
import Reveal from '../components/Reveal';

export default function Home() {
  return (
    <div className="space-y-0">
      <Hero />
      <CountdownBanner />
      <FeatureGrid />

      {/* App & Community Promotion Section */}
      <section className="py-20 bg-white border-t border-bordergrey">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal variant="scale">
            <div className="bg-gradient-to-br from-burgundy via-burgundy-dark to-[#570D16] rounded-3xl p-8 sm:p-14 text-white flex flex-col lg:flex-row items-center justify-between gap-10 shadow-xl">
              <div className="max-w-xl space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs uppercase tracking-widest font-semibold text-white/90">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>Real-Time Humanitarian Dispatch</span>
                </div>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight">
                  Emergency Alerts When Every Minute Counts.
                </h2>
                <p className="text-sm text-white/90 leading-relaxed">
                  Receive urgent broadcast notifications when your blood group is needed at nearby surgical trauma units. Verify your email via OTP and manage dispatch alerts in your BloodConnect dashboard.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    to="/register"
                    className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-burgundy text-xs uppercase tracking-wider font-bold shadow hover:bg-neutralgrey btn-lift"
                  >
                    <span>Join as Volunteer Donor</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    to="/find-donors"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 border border-white/25 text-white text-xs uppercase tracking-wider font-semibold hover:bg-white/20 btn-lift"
                  >
                    <Search className="w-4 h-4" />
                    <span>Find Compatible Donors</span>
                  </Link>
                </div>
              </div>

              <div className="w-full sm:w-72 rounded-2xl bg-white/10 border border-white/20 p-6 flex flex-col justify-between gap-6 backdrop-blur-md animate-float-slow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                    Live SOS Protocol
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="space-y-2 text-center py-2">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-white/15 flex items-center justify-center">
                    <ShieldAlert className="w-6 h-6 text-white animate-heartbeat" />
                  </div>
                  <h4 className="text-lg font-bold font-editorial">Live Emergency Triage</h4>
                  <p className="text-xs text-white/75 leading-relaxed">
                    Instant matching across verified donors & emergency blood requests.
                  </p>
                </div>
                <Link
                  to="/emergency"
                  className="bg-white/20 hover:bg-white/30 btn-lift rounded-full py-2.5 text-center text-xs font-semibold"
                >
                  Open Emergency Console
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
