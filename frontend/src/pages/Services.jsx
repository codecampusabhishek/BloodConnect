import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Siren,
  Activity,
  ShieldCheck,
  Award,
  MapPin,
  ArrowRight
} from 'lucide-react';
import Reveal from '../components/Reveal';

const SERVICES = [
  {
    icon: Activity,
    title: 'Smart Compatibility Matching',
    desc: 'Ranks nearby donors using clinical ABO/Rh compatibility, Haversine distance, availability status, and 56-day eligibility.',
    to: '/find-donors',
    cta: 'Find Donors'
  },
  {
    icon: Siren,
    title: 'Real-Time Emergency SOS Dispatch',
    desc: 'Broadcasts urgent trauma blood alerts via Socket.IO to up to 30 compatible nearby donors with live ETA tracking.',
    to: '/emergency',
    cta: 'Open SOS Console'
  },
  {
    icon: MapPin,
    title: 'Interactive Donor Radar',
    desc: 'Filter verified donors across Indian cities by blood group and distance without compromising residential privacy.',
    cta: 'Coming Soon',
    disabled: true
  },
  {
    icon: ShieldCheck,
    title: 'OTP Verification',
    desc: 'Role-isolated dashboards for donors, recipients, and administrators with medical ID review and audit logging.',
    to: '/register',
    cta: 'Get Verified'
  },
  {
    icon: Award,
    title: 'Donation Ledger & Certificates',
    desc: 'Verified donations earn reward points, milestone badges, and auditable BloodConnect donation certificates.',
    to: '/login',
    cta: 'View Dashboard'
  },
  {
    icon: Search,
    title: 'AI Blood-Donation Assistant',
    desc: '24/7 assistant for compatibility rules, donation guidelines, and verified blood bank reserve lookups.',
    cta: 'Coming Soon',
    disabled: true
  }
];

export default function Services() {
  return (
    <div className="bg-offwhite py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="inline-block px-3.5 py-1 rounded-full bg-burgundy-soft text-burgundy text-xs font-semibold uppercase tracking-widest">
            Platform Services
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-darktext tracking-tight">
            End-to-End Blood Mobilization Services
          </h1>
          <p className="text-subtext text-base leading-relaxed">
            Built for rapid clinical response, donor safety, and transparent coordination across donors, recipients, and administrators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((service, idx) => {
            const Icon = service.icon;
            const isDisabled = Boolean(service.disabled);
            return (
              <Reveal key={service.title} delay={idx * 70} className="flex">
                <div
                  aria-disabled={isDisabled || undefined}
                  className={`w-full bg-white rounded-3xl p-7 border border-bordergrey transition-all flex flex-col justify-between gap-6 ${
                    isDisabled
                      ? 'opacity-65 cursor-not-allowed select-none bg-neutralgrey/40'
                      : 'card-hover hover:border-burgundy/40 group'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 ${
                          isDisabled
                            ? 'bg-neutralgrey text-subtext'
                            : 'bg-burgundy/10 text-burgundy group-hover:scale-110'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      {isDisabled && (
                        <span className="px-2.5 py-1 rounded-full bg-neutralgrey border border-bordergrey text-[10px] font-semibold uppercase tracking-wider text-subtext">
                          Disabled • Coming Soon
                        </span>
                      )}
                    </div>
                    <h2 className="font-editorial text-xl font-bold text-darktext">
                      {service.title}
                    </h2>
                    <p className="text-sm text-subtext leading-relaxed">{service.desc}</p>
                  </div>

                  {isDisabled ? (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-subtext cursor-not-allowed w-fit"
                    >
                      <span>{service.cta}</span>
                    </button>
                  ) : (
                    <Link
                      to={service.to}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-burgundy hover:text-burgundy-dark"
                    >
                      <span>{service.cta}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </div>
  );
}