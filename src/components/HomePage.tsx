import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  FilePlus2,
  FileText,
} from 'lucide-react';
import type { CampusObservation, PublicStats } from '../types.ts';
import type { PageView } from './AppShell.tsx';
import { ObservationsSection } from './ObservationsSection.tsx';
import { StatCard } from './ui/StatCard.tsx';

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Compact Two-Column Hero */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[10px] p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Column */}
          <div className="md:col-span-7 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
              <span>
                JAIN (Deemed-to-be University) · FET · B.Tech CSE (CTIS)
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl sm:text-[36px] font-semibold tracking-tight text-[#0F172A] dark:text-white leading-[1.15]">
              Smart Campus Issues &amp; Complaint Management
            </h1>

            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Report campus facility, connectivity, transport, and safety issues
              with evidence, and track resolution transparently with campus
              administrators.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onReportProblem}
                className="cc-btn cc-btn-primary inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-[8px] whitespace-nowrap"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Report a problem</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('observations')}
                className="cc-btn group inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[8px] whitespace-nowrap"
              >
                <span>Browse issues</span>
                <ArrowRight className="w-4 h-4 text-slate-400 cc-arrow" />
              </button>
            </div>
          </div>

          {/* Right Column: Rounded Campus Photo Frame */}
          <div className="md:col-span-5">
            <div className="group relative rounded-[10px] overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 h-[210px] sm:h-[240px] md:h-[260px]">
              {!imageFailed ? (
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-12-09_at_9.13.56_PM_6d2420e0.jpeg"
                  alt="JAIN (Deemed-to-be University) Faculty of Engineering and Technology Campus Building"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover object-center transition-transform duration-200 ease-out group-hover:scale-[1.02]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#0B1F3A] text-white">
                  <Building2 className="w-8 h-8 text-sky-300 mb-2" />
                  <p className="font-display text-sm font-semibold">
                    JAIN (Deemed-to-be University)
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Faculty of Engineering and Technology
                  </p>
                </div>
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 px-4 py-3 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white truncate">
                  JAIN University · FET Main Campus
                </p>
                <span className="text-[11px] font-mono tabular-nums text-slate-200 shrink-0">
                  2026–27
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Responsive KPI Cards: 4 desktop / 2 tablet / 1 mobile */}
      <section aria-label="Campus issue statistics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Campus Issues"
            value={stats.totalObservations}
            hint="Documented in directory"
            icon={Compass}
            tone="neutral"
          />
          <StatCard
            label="Reported Problems"
            value={stats.totalComplaints}
            hint="Submitted by students"
            icon={FileText}
            tone="blue"
          />
          <StatCard
            label="Pending Reports"
            value={stats.pendingReview + stats.inProgress}
            hint="Under review or in progress"
            icon={Clock}
            tone="amber"
          />
          <StatCard
            label="Resolved Reports"
            value={stats.resolvedComplaints}
            hint="Verified and closed"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>
      </section>

      {/* Borderless Quick Actions Toolbar */}
      <section aria-label="Quick actions" className="flex flex-wrap items-center justify-between gap-3 py-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onReportProblem}
            className="cc-btn cc-btn-primary h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-[8px] whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Report a problem</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('observations')}
            className="cc-btn h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[8px] whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Explore Issue Directory</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('track')}
            className="cc-btn h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[8px] whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Track My Reports</span>
          </button>
        </div>
      </section>

      {/* Recent Campus Issues Directory */}
      <ObservationsSection
        observations={observations}
        onReportObservation={onReportObservation}
        title="Recent Campus Issues"
        subtitle="Documented campus infrastructure, connectivity, transport, and safety issues. Inspect issue details or report a problem."
        embedded
      />
    </div>
  );
}
