import { useCallback, useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AboutPage } from './components/AboutPage.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AppShell, type PageView } from './components/AppShell.tsx';
import { ComplaintTrackingPage } from './components/ComplaintTrackingPage.tsx';
import { HomePage } from './components/HomePage.tsx';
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
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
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

  const navigate = useCallback((page: PageView) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReportProblem = useCallback(() => {
    setPrefilledObservation(null);
    navigate('report');
  }, [navigate]);

  const handleReportObservation = useCallback(
    (obs: CampusObservation) => {
      setPrefilledObservation(obs);
      navigate('report');
    },
    [navigate],
  );

  const handleLogout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    notify('success', 'You have been signed out.');
  }, [notify]);

  return (
    <MotionConfig reducedMotion="user">
      <AppShell
        currentPage={currentPage}
        onNavigate={navigate}
        user={user}
        observations={observations}
        onNotify={notify}
        onLogout={handleLogout}
        globalSearchQuery={globalSearchQuery}
        onGlobalSearch={setGlobalSearchQuery}
      >
        <motion.div
          key={currentPage === 'report' ? 'student' : currentPage}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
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
              initialSearchQuery={globalSearchQuery}
              title="Issue Directory"
              subtitle="Explore campus issues across infrastructure, Wi-Fi, transport, safety, and student amenities. Select any item to inspect issue details or report a problem."
            />
          )}

          {currentPage === 'track' && (
            <ComplaintTrackingPage
              user={user}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {(currentPage === 'student' || currentPage === 'report') && (
            <StudentDashboard
              user={user}
              observations={observations}
              prefilledObservation={prefilledObservation}
              mode={currentPage === 'report' ? 'report' : 'dashboard'}
              onClearPrefill={() => setPrefilledObservation(null)}
              onAuthSuccess={(loggedInUser) => setUser(loggedInUser)}
              onNotify={notify}
              onComplaintsChanged={refreshPublicData}
              onSelectObservationToReport={(obs) =>
                setPrefilledObservation(obs)
              }
              onNavigate={navigate}
            />
          )}

          {currentPage === 'admin' && (
            <AdminDashboard
              user={user}
              observations={observations}
              onAuthSuccess={(loggedInUser) => setUser(loggedInUser)}
              onNotify={notify}
              onDataChanged={refreshPublicData}
            />
          )}

          {currentPage === 'about' && <AboutPage onNavigate={navigate} />}
        </motion.div>
      </AppShell>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
