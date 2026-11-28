import React from 'react';
import { Link } from 'react-router-dom';
import { Droplet, Siren, ArrowRight, ShieldCheck, Search } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#121212] text-[#A3A3A3] pt-16 pb-10 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-14">
          {/* Brand & Mission */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-burgundy to-burgundy-dark flex items-center justify-center text-white shadow">
                <Droplet className="w-5 h-5 fill-current" />
              </div>
              <span className="font-editorial text-2xl font-bold text-white tracking-tight">
                BloodConnect
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#8A8A8A]">
              A humanitarian healthcare network uniting verified voluntary blood donors, families, and emergency responders in critical medical moments.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] uppercase tracking-wider font-semibold text-emerald-400">
                24/7 Dispatch Active
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-widest mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-white transition">Home</Link></li>
              <li><Link to="/about" className="hover:text-white transition">About</Link></li>
              <li><Link to="/services" className="hover:text-white transition">Services</Link></li>
              <li><Link to="/find-donors" className="hover:text-white transition">Find Donors</Link></li>
              <li><Link to="/emergency" className="hover:text-white transition">Emergency SOS</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Become a Donor</Link></li>
              <li><Link to="/admin" className="hover:text-white transition text-white/90 font-medium">Admin Portal</Link></li>
            </ul>
          </div>

          {/* Healthcare Standards */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-widest mb-4">
              Clinical Standards
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-burgundy-crimson" />
                <span>WHO 56-Day Eligibility</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-burgundy-crimson" />
                <span>Email OTP Verification</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-burgundy-crimson" />
                <span>RBC Compatibility Matching</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-burgundy-crimson" />
                <span>Role-Based Access Control</span>
              </li>
            </ul>
          </div>

          {/* Rapid Dispatch */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-widest mb-4">
              Rapid Response
            </h4>
            <p className="text-sm text-[#8A8A8A] mb-4">
              Need blood urgently or ready to help nearby patients? Launch emergency triage or search compatible donors.
            </p>
            <div className="space-y-2.5">
              <Link
                to="/emergency"
                className="w-full py-2.5 px-4 rounded-xl bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark transition flex items-center justify-center gap-2"
              >
                <Siren className="w-3.5 h-3.5" />
                <span>Broadcast SOS Alert</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/find-donors"
                className="w-full py-2.5 px-4 rounded-xl border border-neutral-700 bg-[#1C1C1C] text-white text-xs font-semibold hover:border-burgundy transition flex items-center justify-center gap-2"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Find Compatible Donors</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6E6E6E]">
          <p>© 2026 BloodConnect Humanitarian Foundation. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/find-donors" className="hover:text-white transition">Donor Directory</Link>
            <Link to="/emergency" className="hover:text-white transition">Emergency Protocol</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
