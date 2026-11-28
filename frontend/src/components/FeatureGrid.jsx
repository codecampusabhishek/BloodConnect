import React from 'react';
import { Link } from 'react-router-dom';
import Reveal from './Reveal';

const FEATURES = [
  {
    title: 'SOS Emergency Blood Request',
    desc: 'Allows recipients to send emergency blood requests and instantly notify nearby matching donors during critical situations.',
    link: '/emergency',
    icon: ''
  },
  {
    title: 'Real-Time Donor Availability Map',
    desc: 'Displays available donors on an interactive map, sorted by their distance from the recipient.',
    disabled: true,
    icon: ''
  },
  {
    title: 'AI-Based Smart Donor Matching',
    desc: 'Matches donors with recipients based on blood group compatibility, location, availability, and previous response rate.',
    link: '/find-donors',
    icon: ''
  },
  {
    title: 'Automated Donor Eligibility Reminders',
    desc: 'Sends notifications when donors become eligible to donate blood again.',
    disabled: true,
    icon: ''
  },
  {
    title: 'Rewards and Gamification',
    desc: 'Provides achievement badges, rewards, and a leaderboard to encourage regular blood donation.',
    link: '/rewards',
    icon: ''
  },
  {
    title: 'Secure Real-Time Chat',
    desc: 'Enables donors and recipients to communicate directly without revealing their personal contact details.',
    disabled: true,
    icon: ''
  },
  {
    title: 'Blood Bank Inventory Integration',
    desc: 'Displays available blood units and stock information at nearby hospitals and blood banks.',
    disabled: true,
    icon: ''
  },
  {
    title: 'Verified Donor Trust Score',
    desc: 'Builds donor credibility through verification and a trust score based on authenticity and reliability.',
    link: '/donor-trust',
    icon: ''
  }
];

export default function FeatureGrid() {
  return (
    <section className="py-24 bg-white border-b border-bordergrey">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">Engineered for Life Support</span>
          <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-darktext tracking-tight mt-2 mb-4">
            A Complete Care Ecosystem
          </h2>
          <p className="text-subtext text-base">
            Every feature is purpose-built to accelerate voluntary blood mobilization and safeguard clinical standards.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat, idx) => {
            const isDisabled = Boolean(feat.disabled);
            return (
              <Reveal key={idx} delay={idx * 60} className="flex">
                <div
                  aria-disabled={isDisabled || undefined}
                  className={`w-full p-8 rounded-2xl bg-white border border-bordergrey transition-all flex flex-col justify-between ${
                    isDisabled
                      ? 'opacity-65 cursor-not-allowed select-none bg-neutralgrey/40'
                      : 'card-hover hover:border-burgundy/30 group'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-6">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl transition-transform duration-300 ${
                          isDisabled
                            ? 'bg-neutralgrey text-subtext'
                            : 'bg-burgundy/10 text-burgundy group-hover:scale-110'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      {isDisabled && (
                        <span className="px-2.5 py-1 rounded-full bg-neutralgrey border border-bordergrey text-[10px] font-semibold uppercase tracking-wider text-subtext">
                          Disabled
                        </span>
                      )}
                    </div>
                    <h3
                      className={`text-lg font-bold text-darktext mb-2 transition-colors ${
                        isDisabled ? '' : 'group-hover:text-burgundy'
                      }`}
                    >
                      {feat.title}
                    </h3>
                    <p className="text-sm text-subtext leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>

                  <div className="pt-6 mt-6 border-t border-bordergrey/60">
                    {isDisabled ? (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="text-xs font-semibold uppercase tracking-wider text-subtext cursor-not-allowed"
                      >
                        Coming Soon
                      </button>
                    ) : (
                      <Link
                        to={feat.link}
                        className="text-xs font-semibold uppercase tracking-wider text-burgundy hover:text-burgundy-dark inline-flex items-center gap-1.5"
                      >
                        <span>Learn More</span>
                        <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">&rarr;</span>
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
