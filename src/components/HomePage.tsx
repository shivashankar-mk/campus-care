import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FilePlus2,
  ShieldCheck,
} from 'lucide-react';
import type { CampusObservation, PublicStats } from '../types.ts';
import { CampusCareLogo } from './Icons.tsx';
import { ObservationsSection } from './ObservationsSection.tsx';
import type { PageView } from './Navbar.tsx';

interface HomePageProps {
  stats: PublicStats;
  observations: CampusObservation[];
  onNavigate: (page: PageView) => void;
  onReportProblem: () => void;
  onReportObservation: (obs: CampusObservation) => void;
}

export function HomePage({
  stats,
  observations,
  onNavigate,
  onReportProblem,
  onReportObservation,
}: HomePageProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const scrollToObservations = () => {
    const el = document.getElementById('campus-observations');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      onNavigate('observations');
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#0B1F3A] via-[#0F294A] to-[#133560] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Content Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-5">
                <CampusCareLogo className="w-10 h-10 shrink-0" />
                <div className="text-xs sm:text-sm text-sky-200 leading-snug">
                  <p className="font-semibold text-white">
                    JAIN (Deemed-to-be University)
                  </p>
                  <p>
                    Faculty of Engineering &amp; Technology · B.Tech CSE (CTIS)
                    2026–27
                  </p>
                </div>
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.12] max-w-xl"
                style={{
                  fontSize: 'clamp(2rem, 3.6vw, 3.15rem)',
                  textWrap: 'balance',
                }}
              >
                Welcome to Campus Care
              </h1>

              <p className="mt-3 text-base sm:text-lg font-medium text-sky-200">
                Smart Campus Observation &amp; Complaint Management System
              </p>

              <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                A dedicated university platform empowering students to inspect
                documented campus observations, report facility or IT issues
                with location evidence, and track every complaint from
                submission through verified administrative resolution.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onReportProblem}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B1F3A] bg-white hover:bg-sky-50 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <FilePlus2 className="w-4 h-4 text-blue-700" />
                  <span>Report a Problem</span>
                </button>

                <button
                  type="button"
                  onClick={scrollToObservations}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/25 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                >
                  <span>View Observations</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Image Column: Uploaded JAIN University Building Photo */}
            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-white/15 bg-slate-900 shadow-xl min-h-[260px] sm:min-h-[340px] lg:min-h-[390px]">
                {!imageFailed ? (
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-12-09_at_9.13.56_PM_6d2420e0.jpeg"
                    alt="JAIN (Deemed-to-be University) Faculty of Engineering and Technology Campus Building"
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8]/40">
                    <Building2 className="w-12 h-12 text-sky-300 mb-3" />
                    <p className="font-display font-semibold text-white">
                      JAIN (Deemed-to-be University)
                    </p>
                    <p className="text-xs text-sky-200 mt-1">
                      Faculty of Engineering and Technology Campus
                    </p>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-sky-200">
                      Academic Block · Main Campus
                    </p>
                    <p className="text-sm font-medium text-white">
                      JAIN (Deemed-to-be University) · FET
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Dashboard Statistics Strip */}
          <div className="mt-10 bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-slate-500">
                Total Campus Observations
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
                {stats.totalObservations}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Documented campus findings
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-slate-500">
                Total Complaints Logged
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-blue-700">
                {stats.totalComplaints}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Student reports recorded
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-slate-500">
                Active Review &amp; Progress
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-sky-700">
                {stats.pendingReview + stats.inProgress}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Under evaluation or repair
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-slate-500">
                Resolved Complaints
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-emerald-700">
                {stats.resolvedComplaints}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Verified &amp; closed by admin
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Overview Strip */}
      <section className="bg-blue-50/60 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
                  01. Browse Observations
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Review documented campus maintenance, Wi-Fi, transport, and
                  safety observations with suggested engineering fixes.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
                  02. Submit &amp; Attach Photo
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Sign in with your student account to log specific locations,
                  descriptions, and optional photo evidence in seconds.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
                  03. Track Admin Response
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Monitor live status stages from Submitted to Resolved and read
                  direct action notes from campus administrators.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ten Campus Observations Section */}
      <ObservationsSection
        observations={observations}
        onReportObservation={onReportObservation}
      />
    </div>
  );
}
