import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Reveal from './Reveal';

export default function CountdownBanner() {
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const needsCount = Math.max(1, Math.floor(secondsElapsed / 2));

  return (
    <section className="bg-burgundy text-white py-6 border-y border-burgundy-dark shadow-sm">
      <Reveal variant="fade">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Left Side: Clock pill icon & Urgency headline */}
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2 bg-[#77151F] px-4 py-2 rounded-full border border-white/10 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <svg className="w-5 h-5 text-white/90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-mono text-base font-bold text-white tracking-wider">{secondsElapsed}s</span>
            </div>
            <div>
              <h3 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight text-white">
                Every Two Seconds, Someone Needs Blood.
              </h3>
              <p className="text-xs sm:text-sm text-white/80 mt-0.5">
                Approx. <span className="font-bold text-white">{needsCount} patient{needsCount === 1 ? '' : 's'}</span> required critical blood products since you opened this page.
              </p>
            </div>
          </div>

          {/* Right Side: Quick Action CTAs */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
            <Link
              to="/emergency"
              className="px-5 py-2.5 rounded-full bg-white text-burgundy text-xs uppercase tracking-wider font-semibold hover:bg-neutralgrey btn-lift shadow-sm"
            >
              Emergency SOS
            </Link>
            <Link
              to="/find-donors"
              className="px-5 py-2.5 rounded-full bg-white/10 border border-white/20 text-white text-xs uppercase tracking-wider font-medium hover:bg-white/20 btn-lift"
            >
              Nearby Donors
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
