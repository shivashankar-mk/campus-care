import { useCallback, useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AboutPage } from './components/AboutPage.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { ComplaintTrackingPage } from './components/ComplaintTrackingPage.tsx';
import { HomePage } from './components/HomePage.tsx';
import { CampusCareLogo } from './components/Icons.tsx';
import { Navbar, type PageView } from './components/Navbar.tsx';
import { ObservationsSection } from './components/ObservationsSection.tsx';
import { StudentDashboard } from './components/StudentDashboard.tsx';
import { ToastContainer, type ToastMessage } from './components/Toast.tsx';
import { INITIAL_OBSERVATIONS } from './data/seedData.ts';
import {
  fetchCurrentUser,
  fetchObservations,
  fetchStats,
  setStoredToken,
} from './lib/api.ts';
import type { CampusObservation, PublicStats, UserProfile } from './types.ts';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [observations, setObservations] =
    useState<CampusObservation[]>(INITIAL_OBSERVATIONS);
  const [stats, setStats] = useState<PublicStats>({
    totalObservations: 10,
    totalComplaints: 5,
    pendingReview: 2,
    inProgress: 2,
    resolvedComplaints: 1,
  });
  const [prefilledObservation, setPrefilledObservation] =
    useState<CampusObservation | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshPublicData = useCallback(async () => {
    try {
      const [obsList, publicStats] = await Promise.all([
        fetchObservations(),
        fetchStats(),
      ]);
      setObservations(obsList);
      setStats(publicStats);
    } catch {
      // Keep existing state if transient error occurs
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
    fetchCurrentUser().then((currentUser) => {
      if (currentUser) setUser(currentUser);
    });
  }, [refreshPublicData]);

  const navigate = (page: PageView) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReportProblem = () => {
    setPrefilledObservation(null);
    navigate('student');
  };

  const handleReportObservation = (obs: CampusObservation) => {
    setPrefilledObservation(obs);
    navigate('student');
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    notify('success', 'You have been signed out.');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar currentPage={currentPage} onNavigate={navigate} user={user} />

        <main className="flex-1">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {currentPage === 'home' && (
              <HomePage
                stats={stats}
                observations={observations}
                onNavigate={navigate}
                onReportProblem={handleReportProblem}
                onReportObservation={handleReportObservation}
              />
            )}

            {currentPage === 'observations' && (
              <ObservationsSection
                observations={observations}
                onReportObservation={handleReportObservation}
                title="All Campus Observations"
                subtitle="Browse documented observations across infrastructure, Wi-Fi, transport, safety, and student amenities. Select any item to file a detailed complaint."
              />
            )}

            {currentPage === 'track' && (
              <ComplaintTrackingPage
                user={user}
                onNavigate={navigate}
                onNotify={notify}
              />
            )}

            {currentPage === 'student' && (
              <StudentDashboard
                user={user}
                observations={observations}
                prefilledObservation={prefilledObservation}
                onClearPrefill={() => setPrefilledObservation(null)}
                onAuthSuccess={(loggedInUser) => setUser(loggedInUser)}
                onLogout={handleLogout}
                onNotify={notify}
                onComplaintsChanged={refreshPublicData}
                onSelectObservationToReport={(obs) =>
                  setPrefilledObservation(obs)
                }
              />
            )}

            {currentPage === 'admin' && (
              <AdminDashboard
                user={user}
                observations={observations}
                onAuthSuccess={(loggedInUser) => setUser(loggedInUser)}
                onLogout={handleLogout}
                onNotify={notify}
                onDataChanged={refreshPublicData}
              />
            )}

            {currentPage === 'about' && <AboutPage onNavigate={navigate} />}
          </motion.div>
        </main>

        {/* Quiet Academic Footer */}
        <footer className="bg-[#0B1F3A] text-slate-300 border-t border-blue-950 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
              <div className="md:col-span-6 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <CampusCareLogo className="w-7 h-7 shrink-0" />
                  <span className="font-display text-base font-bold text-white">
                    Campus Care
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                  Smart Campus Observation &amp; Complaint Management System ·
                  JAIN (Deemed-to-be University), Faculty of Engineering and
                  Technology · B.Tech CSE (CTIS), Academic Year 2026–27.
                </p>
              </div>

              <div className="md:col-span-3 space-y-2">
                <p className="text-xs font-semibold text-white">Navigation</p>
                <div className="flex flex-col items-start gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="hover:text-white transition-colors"
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('observations')}
                    className="hover:text-white transition-colors"
                  >
                    Campus Observations
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('track')}
                    className="hover:text-white transition-colors"
                  >
                    Complaint Tracking
                  </button>
                </div>
              </div>

              <div className="md:col-span-3 space-y-2">
                <p className="text-xs font-semibold text-white">Portals</p>
                <div className="flex flex-col items-start gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => navigate('student')}
                    className="hover:text-white transition-colors"
                  >
                    Student Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className="hover:text-white transition-colors"
                  >
                    Administrator Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('about')}
                    className="hover:text-white transition-colors"
                  >
                    About &amp; Setup Guide
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
              <p>
                Demonstration Academic Project · Saved locally for campus
                evaluation; complaints are not sent to official college
                administrators.
              </p>
              <p className="font-mono tabular-nums shrink-0">
                B.Tech CSE (CTIS) · 2026–27
              </p>
            </div>
          </div>
        </footer>

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
