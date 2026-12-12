import { BookOpen, CheckCircle2, ShieldCheck, Terminal, Users } from 'lucide-react';
import type { PageView } from './Navbar.tsx';

export function AboutPage({ onNavigate }: { onNavigate: (page: PageView) => void }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header Banner */}
      <section className="bg-[#0B1F3A] text-white rounded-2xl p-8 sm:p-10 border border-blue-900">
        <p className="text-xs font-semibold text-sky-300 tracking-wide">
          JAIN (Deemed-to-be University) · Faculty of Engineering and Technology
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight">
          About Campus Care
        </h1>
        <p className="mt-3 text-slate-200 text-base leading-relaxed max-w-3xl">
          Campus Care is a first-year B.Tech Computer Science and Engineering
          (CTIS) academic project for the 2026–27 session, designed to bridge
          everyday student campus observations with structured administrative
          action.
        </p>
        <div className="mt-6 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-sky-300 text-xs">Institution</p>
            <p className="font-semibold text-white mt-0.5">
              JAIN (Deemed-to-be University)
            </p>
          </div>
          <div>
            <p className="text-sky-300 text-xs">Department &amp; Course</p>
            <p className="font-semibold text-white mt-0.5">
              FET · B.Tech CSE (CTIS)
            </p>
          </div>
          <div>
            <p className="text-sky-300 text-xs">Academic Year</p>
            <p className="font-semibold text-white mt-0.5 font-mono tabular-nums">
              2026–27
            </p>
          </div>
        </div>
      </section>

      {/* Why Created & Importance */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-7">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center mb-4">
            <BookOpen className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            Why This Project Was Created
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            In large engineering campuses, day-to-day issues such as pipe
            leakages, classroom projector failures, slow Wi-Fi zones, or bus
            ride discomfort often go unreported or get lost in informal verbal
            messages. Campus Care replaces scattered reporting with a single,
            transparent digital workflow where first-year and senior students
            can log issues clearly and follow their progress.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-7">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center mb-4">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            Importance of Campus Observations
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Before building software, engineering students walked the campus to
            record ten real-world observations—ranging from ground-floor waste
            segregation and cafeteria dish-return layout to honeycomb safety
            hazards and seating shortages. Documenting observations alongside
            practical engineering improvements trains students to diagnose root
            causes rather than merely listing complaints.
          </p>
        </div>
      </section>

      {/* How Students & Admins Use the System */}
      <section className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Users className="w-5 h-5 text-blue-700" />
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            How Students &amp; Administrators Use Campus Care
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">
              For College Students
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Browse all ten baseline campus observations and click
                  &ldquo;Report an Issue&rdquo; to pre-fill a complaint.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Register or sign in with your university email and USN to keep
                  your submitted complaints private and organized.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Attach an optional photo, specify exact building/floor
                  location, and track live status updates and admin replies.
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('student')}
              className="mt-2 inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-blue-700 transition-colors"
            >
              Open Student Portal
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">
              For Campus Administrators
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Review all incoming student complaints in one searchable,
                  category-filterable dashboard with attached photos.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Update complaint stages (Submitted, Under Review, In Progress,
                  Resolved) and publish official response notes.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Add, edit, or retire campus observation entries as facilities
                  evolve across the academic year.
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="mt-2 inline-flex items-center px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              Open Admin Portal
            </button>
          </div>
        </div>
      </section>

      {/* Expected Benefits */}
      <section className="bg-blue-50/70 border border-blue-100 rounded-2xl p-7 sm:p-8">
        <h2 className="font-display text-xl font-bold text-[#0B1F3A] mb-4">
          Expected Benefits for the College
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Faster Issue Resolution',
              desc: 'Exact location tags and photos help maintenance teams locate faults on the first visit.',
            },
            {
              title: 'Student Accountability',
              desc: 'First-year students actively participate in keeping classrooms, labs, and grounds safe.',
            },
            {
              title: 'Data-Driven Upkeep',
              desc: 'Category trends highlight recurring pain points such as Wi-Fi congestion or seating gaps.',
            },
            {
              title: 'Transparent Communication',
              desc: 'Clear status timelines eliminate guesswork and build trust between students and staff.',
            },
          ].map((benefit) => (
            <div
              key={benefit.title}
              className="bg-white border border-slate-200 rounded-xl p-5"
            >
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                {benefit.title}
              </h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {benefit.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Local Setup & Execution Instructions */}
      <section className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-8">
        <div className="flex items-center gap-2.5 mb-3">
          <Terminal className="w-5 h-5 text-blue-700" />
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            Local Installation &amp; Execution Guide
          </h2>
        </div>
        <p className="text-sm text-slate-600 mb-4">
          Demonstration Notice: This system uses a local demonstration login
          and persistent JSON file storage (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">data/campus-care-db.json</code>).
          Submitted complaints are saved locally for project demonstration and are
          not transmitted to official university authorities.
        </p>

        <div className="bg-slate-900 text-slate-100 rounded-xl p-5 font-mono text-xs sm:text-sm overflow-x-auto space-y-1.5">
          <p className="text-slate-400"># 1. Install project dependencies</p>
          <p>npm install</p>
          <p className="text-slate-400 pt-2"># 2. Start the development server (Express API + React Vite)</p>
          <p>npm run dev</p>
          <p className="text-slate-400 pt-2"># 3. Build for production &amp; run</p>
          <p>npm run build &amp;&amp; NODE_ENV=production npm start</p>
        </div>
      </section>
    </div>
  );
}
