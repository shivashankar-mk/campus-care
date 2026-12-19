import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  BookOpen,
  ClipboardList,
  Compass,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import type { CampusObservation, UserProfile } from '../types.ts';
import { FloatingAssistant } from './FloatingAssistant.tsx';
import { CampusCareLogo } from './Icons.tsx';
import { Modal } from './ui/Modal.tsx';

export type PageView =
  | 'home'
  | 'observations'
  | 'report'
  | 'track'
  | 'student'
  | 'admin'
  | 'about';

interface NavItem {
  id: PageView;
  label: string;
  icon: typeof Home;
}

interface AppShellProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  user: UserProfile | null;
  observations: CampusObservation[];
  onNotify: (type: 'success' | 'error', message: string) => void;
  onLogout: () => void;
  globalSearchQuery: string;
  onGlobalSearch: (query: string) => void;
  children: ReactNode;
}

const THEME_STORAGE_KEY = 'campus_care_theme';

function getInitialDarkMode(): boolean {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
  } catch {
    // Ignore storage errors
  }
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export function AppShell({
  currentPage,
  onNavigate,
  user,
  observations,
  onNotify,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkMode);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);

  // Sync .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Follow system preference when user hasn't saved an explicit choice
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem(THEME_STORAGE_KEY)) {
          setIsDark(e.matches);
        }
      } catch {
        setIsDark(e.matches);
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Close account dropdown on outside click or Escape
  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [profileMenuOpen]);

  // Close mobile menu on Escape and return focus to hamburger button
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [currentPage]);

  // Primary nav items: Admin shown only when user.role === 'admin'
  const navItems: NavItem[] = [
    { id: 'home', label: 'Overview', icon: Home },
    { id: 'observations', label: 'Issues', icon: Compass },
    { id: 'track', label: 'My Reports', icon: ClipboardList },
    ...(user?.role === 'admin'
      ? [{ id: 'admin' as PageView, label: 'Admin', icon: ShieldCheck }]
      : []),
  ];

  const handleSelectPage = (page: PageView) => {
    onNavigate(page);
    setMobileOpen(false);
    setProfileMenuOpen(false);
  };

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'student'
        ? 'Student'
        : 'Guest';

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'GU';

  return (
    <div className="min-h-screen flex flex-col cc-ambient-bg text-slate-900 dark:text-slate-100">
      {/* Top Horizontal Navigation Header */}
      <header className="sticky top-0 z-40 h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* LEFT: Campus Care Logo + Identity */}
          <button
            type="button"
            onClick={() => handleSelectPage('home')}
            className="flex items-center gap-2.5 text-left shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <CampusCareLogo className="w-7 h-7 shrink-0" />
            <div className="leading-tight">
              <span className="font-display text-sm font-semibold tracking-tight text-[#0B1F3A] dark:text-white block whitespace-nowrap">
                Campus Care
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block whitespace-nowrap">
                JAIN University · FET
              </span>
            </div>
          </button>

          {/* CENTER: Primary Horizontal Navigation (hidden below 768px) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? 'bg-slate-100 text-[#0B1F3A] font-semibold dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* RIGHT: Report a problem CTA + Theme Toggle + Account Menu + Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectPage('report')}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Report a problem</span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              {isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Account Avatar Menu */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-xs font-semibold transition-colors"
              >
                {userInitials}
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account options"
                  className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[10px] shadow-lg py-1.5 z-50"
                >
                  {user ? (
                    <>
                      <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {roleLabel} · {user.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setProfileModalOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>Account Details</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() =>
                          handleSelectPage(
                            user.role === 'admin' ? 'admin' : 'student',
                          )
                        }
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {user.role === 'admin'
                            ? 'Admin Portal'
                            : 'Student Portal'}
                        </span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectPage('about')}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                        <span>About</span>
                      </button>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 text-left transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectPage('student')}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Sign in · Student Portal</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectPage('admin')}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Admin Portal</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectPage('about')}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                        <span>About</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Hamburger Toggle (below 768px) */}
            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {mobileOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer (< 768px) */}
        {mobileOpen && (
          <div
            id="mobile-nav-drawer"
            className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg px-4 py-3 space-y-2"
          >
            <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-slate-100 text-[#0B1F3A] font-semibold dark:bg-slate-800 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? 'text-[#0B1F3A] dark:text-white'
                          : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelectPage('report')}
                className="mt-1 w-full flex items-center justify-center gap-2 h-9 px-3 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Report a problem</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-20 sm:pb-8">{children}</main>

      {/* Compact Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <CampusCareLogo className="w-5 h-5 shrink-0" />
            <span>
              Campus Care · JAIN (Deemed-to-be University), FET · B.Tech CSE
              (CTIS)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => handleSelectPage('observations')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Issues
            </button>
            <button
              type="button"
              onClick={() => handleSelectPage('track')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              My Reports
            </button>
            <button
              type="button"
              onClick={() => handleSelectPage('about')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              About
            </button>
            <span className="font-mono tabular-nums text-slate-400">
              Demo project · 2026–27
            </span>
          </div>
        </div>
      </footer>

      {/* Account Details Modal */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Account Details"
        subtitle="Verified Campus Care session"
        maxWidthClass="max-w-md"
      >
        {user ? (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-700 font-semibold flex items-center justify-center text-sm shrink-0">
                {userInitials}
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold text-slate-900 truncate">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
              <span className="ml-auto px-2.5 py-0.5 text-[11px] font-medium rounded-full border bg-slate-100 text-slate-700 border-slate-200">
                {roleLabel}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Department</dt>
                <dd className="font-medium text-slate-900">
                  {user.department}
                </dd>
              </div>
              {user.usn && (
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">University USN</dt>
                  <dd className="font-mono font-medium text-slate-900">
                    {user.usn}
                  </dd>
                </div>
              )}
              {user.semester && (
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Academic Term</dt>
                  <dd className="font-medium text-slate-900">
                    {user.semester}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-slate-500">Storage Mode</dt>
                <dd className="font-mono text-slate-700">
                  Local JSON Persistence
                </dd>
              </div>
            </dl>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="cc-btn h-9 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileModalOpen(false);
                  onLogout();
                }}
                className="cc-btn h-9 px-4 text-xs font-semibold text-white bg-red-700 hover:bg-red-800"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <FloatingAssistant
        user={user}
        observations={observations}
        onNavigate={onNavigate}
        onNotify={onNotify}
      />
    </div>
  );
}
