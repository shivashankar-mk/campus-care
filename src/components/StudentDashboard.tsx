import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  FilePlus2,
  FileText,
  ImagePlus,
  MapPin,
  MessageSquareText,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { COMPLAINT_STATUSES, OBSERVATION_CATEGORIES } from '../data/seedData.ts';
import {
  fetchComplaints,
  loginUser,
  registerStudent,
  submitComplaint,
} from '../lib/api.ts';
import type {
  CampusObservation,
  Complaint,
  ComplaintStatus,
  ObservationCategory,
  UserProfile,
} from '../types.ts';
import type { PageView } from './AppShell.tsx';
import { formatDateTime, ObservationIcon, StatusIndicator } from './Icons.tsx';
import { Modal } from './ui/Modal.tsx';
import { CardListSkeleton, StatsRowSkeleton } from './ui/Skeleton.tsx';
import { StatCard } from './ui/StatCard.tsx';

interface StudentDashboardProps {
  user: UserProfile | null;
  observations: CampusObservation[];
  prefilledObservation: CampusObservation | null;
  mode?: 'dashboard' | 'report';
  onClearPrefill: () => void;
  onAuthSuccess: (user: UserProfile) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onComplaintsChanged: () => void;
  onSelectObservationToReport: (obs: CampusObservation) => void;
  onNavigate: (page: PageView) => void;
}

type StudentTab = 'overview' | 'report' | 'my-complaints';

const CAMPUS_LOCATION_SUGGESTIONS = [
  'Ground Floor Corridor & Utility Wing',
  'Academic Block — 1st Floor',
  'Academic Block — 2nd Floor Classrooms',
  'FET Classrooms (3rd Floor)',
  'Central Library & Study Zone',
  'Main Campus Cafeteria',
  'Ground-Floor Two-Wheeler & Car Parking',
  'Campus Bus Bay',
  'Main Campus Sports Ground',
];

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxDim = 1000;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function StudentDashboard({
  user,
  observations,
  prefilledObservation,
  mode = 'dashboard',
  onClearPrefill,
  onAuthSuccess,
  onNotify,
  onComplaintsChanged,
  onSelectObservationToReport,
  onNavigate,
}: StudentDashboardProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration form state
  const [regName, setRegName] = useState('');
  const [regUsn, setRegUsn] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDepartment, setRegDepartment] = useState('B.Tech CSE (CTIS)');
  const [regSemester, setRegSemester] = useState('1st Year · Sem I');
  const [regPassword, setRegPassword] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<StudentTab>(
    mode === 'report' ? 'report' : 'overview',
  );
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  // Complaint form state
  const [selectedIssueId, setSelectedIssueId] = useState<string>('other');
  const [category, setCategory] = useState<ObservationCategory>('Infrastructure');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageData, setImageData] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<Complaint | null>(
    null,
  );

  // Complaint list filters & image preview modal
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>(
    'All',
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const isStudent = user?.role === 'student';

  useEffect(() => {
    if (mode === 'report') {
      setActiveTab('report');
    } else if (!prefilledObservation) {
      setActiveTab('overview');
    }
  }, [mode, prefilledObservation]);

  const applySelectedIssue = (issueId: string) => {
    setSelectedIssueId(issueId);
    if (issueId === 'other') {
      onClearPrefill();
      setTitle('');
      setLocation('');
      setDescription('');
      return;
    }
    const found = observations.find((o) => o.id === issueId);
    if (found) {
      setCategory(found.category);
      setTitle(found.title);
      setLocation(found.locationHint);
      setDescription(
        `Observed issue related to ${found.title}: ${found.description}`,
      );
    }
  };

  useEffect(() => {
    if (prefilledObservation) {
      setSelectedIssueId(prefilledObservation.id);
      setCategory(prefilledObservation.category);
      setTitle(prefilledObservation.title);
      setLocation(prefilledObservation.locationHint);
      setDescription(
        `Observed issue related to ${prefilledObservation.title}: ${prefilledObservation.description}`,
      );
      setSubmittedReceipt(null);
      setActiveTab('report');
    }
  }, [prefilledObservation, isStudent]);

  useEffect(() => {
    if (!isStudent) {
      setComplaints([]);
      return;
    }
    let cancelled = false;
    setLoadingComplaints(true);
    fetchComplaints()
      .then((list) => {
        if (!cancelled) setComplaints(list);
      })
      .catch((err: Error) => {
        if (!cancelled) onNotify('error', err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingComplaints(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isStudent, user?.id, onNotify]);

  const filteredComplaints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesQuery =
        q === '' ||
        c.referenceCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [complaints, statusFilter, searchTerm]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Please enter your student email and password.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await loginUser({
        email: loginEmail.trim(),
        password: loginPassword,
        expectedRole: 'student',
      });
      onAuthSuccess(res.user);
      onNotify('success', `Signed in as ${res.user.name}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoStudentLogin = async (email: string, password: string) => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await loginUser({
        email,
        password,
        expectedRole: 'student',
      });
      onAuthSuccess(res.user);
      onNotify('success', `Signed in as demo student ${res.user.name}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!regName.trim() || !regUsn.trim() || !regEmail.trim() || !regPassword) {
      setAuthError('All required student fields must be completed.');
      return;
    }
    if (regPassword.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await registerStudent({
        name: regName.trim(),
        usn: regUsn.trim(),
        email: regEmail.trim(),
        department: regDepartment.trim(),
        semester: regSemester.trim(),
        password: regPassword,
      });
      onAuthSuccess(res.user);
      onNotify(
        'success',
        `Account created! Welcome to Campus Care, ${res.user.name}.`,
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please upload a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setFormError('Please select an image smaller than 6 MB.');
      return;
    }
    setFormError('');
    try {
      const compressed = await compressImageFile(file);
      setImageData(compressed);
      setImageName(file.name);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to process image.',
      );
    }
  };

  const handleComplaintSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < 5) {
      setFormError('Please enter a complaint title (at least 5 characters).');
      return;
    }
    if (location.trim().length < 3) {
      setFormError(
        'Please specify the campus location (building, floor, or room).',
      );
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please describe the issue in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitComplaint({
        title: title.trim(),
        category,
        location: location.trim(),
        description: description.trim(),
        observationId:
          selectedIssueId !== 'other' ? selectedIssueId : undefined,
        imageData,
      });

      setComplaints((prev) => [created, ...prev]);
      setSelectedIssueId('other');
      setTitle('');
      setLocation('');
      setDescription('');
      setImageData(undefined);
      setImageName('');
      onClearPrefill();
      onComplaintsChanged();
      setSubmittedReceipt(created);
      onNotify(
        'success',
        `Complaint ${created.referenceCode} submitted successfully.`,
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to submit complaint.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isStudent) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Context Panel */}
          <div className="lg:col-span-5 bg-[#0B1F3A] text-white p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-sky-300">
                Student Portal · Authentication
              </p>
              <h1 className="mt-2 font-display text-xl font-bold leading-snug">
                {mode === 'report'
                  ? 'Sign in to Report an Issue'
                  : 'Access Student Dashboard'}
              </h1>
              <p className="mt-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                Sign in or create a student account to submit campus complaints,
                attach photo evidence, and track administrator responses.
              </p>

              {prefilledObservation && (
                <div className="mt-5 p-3 rounded-md bg-blue-900/60 border border-blue-400/30 text-xs text-sky-100">
                  Selected observation:{' '}
                  <strong className="text-white">
                    {prefilledObservation.title}
                  </strong>
                  . Sign in to continue your report.
                </div>
              )}

              {user?.role === 'admin' && (
                <div className="mt-5 p-3 rounded-md bg-amber-950/60 border border-amber-400/30 text-xs text-amber-100">
                  You are currently signed in as an Administrator. Sign in with
                  a student account below to access student features.
                </div>
              )}
            </div>

            <div className="mt-8 pt-5 border-t border-white/15 space-y-2.5">
              <p className="text-xs font-semibold text-sky-200">
                Quick Demo Student Account
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={() =>
                  handleDemoStudentLogin(
                    'student@example.com',
                    'demo-student-pass',
                  )
                }
                className="w-full text-left p-3 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
              >
                <p className="text-xs font-semibold text-white">
                  Shivashankar · 26BTRCF048
                </p>
                <p className="text-[11px] text-sky-200 mt-0.5">
                  Click for instant demo sign-in
                </p>
              </button>
              <p className="text-[11px] text-slate-300 leading-relaxed pt-1">
                Demonstration portal for academic evaluation. Complaints are
                saved locally.
              </p>
            </div>
          </div>

          {/* Right Auth Form */}
          <div className="lg:col-span-7 p-6 sm:p-8">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-md w-fit mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`h-8 px-3.5 text-xs font-semibold rounded transition-colors ${
                  authMode === 'login'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`h-8 px-3.5 text-xs font-semibold rounded transition-colors ${
                  authMode === 'register'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register Student
              </button>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-xs font-medium text-red-800"
              >
                {authError}
              </div>
            )}

            {authMode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="student-login-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    University Email Address
                  </label>
                  <input
                    id="student-login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="student-login-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="student-login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full h-10 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-md transition-colors"
                >
                  {authLoading
                    ? 'Signing in...'
                    : 'Sign In to Student Dashboard'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-usn"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      University USN
                    </label>
                    <input
                      id="reg-usn"
                      type="text"
                      required
                      value={regUsn}
                      onChange={(e) => setRegUsn(e.target.value)}
                      placeholder="e.g., 26BTRCF048"
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    College Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-dept"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Department / Program
                    </label>
                    <input
                      id="reg-dept"
                      type="text"
                      value={regDepartment}
                      onChange={(e) => setRegDepartment(e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-sem"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Year &amp; Semester
                    </label>
                    <input
                      id="reg-sem"
                      type="text"
                      value={regSemester}
                      onChange={(e) => setRegSemester(e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Create Password (min. 6 characters)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Choose a password"
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full h-10 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors"
                >
                  {authLoading
                    ? 'Creating Account...'
                    : 'Create Student Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = complaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'Under Review',
  ).length;
  const inProgressCount = complaints.filter(
    (c) => c.status === 'In Progress',
  ).length;
  const resolvedCount = complaints.filter(
    (c) => c.status === 'Resolved',
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Welcome & Quick Shortcuts Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-blue-700">Student Portal</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-medium text-slate-700">
              {user.usn}
            </span>
            <span aria-hidden="true">·</span>
            <span>{user.department}</span>
            {user.semester && (
              <>
                <span aria-hidden="true">·</span>
                <span>{user.semester}</span>
              </>
            )}
          </div>
          <h1 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#0B1F3A]">
            Welcome back, {user.name}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Monitor your submitted campus complaints, review administrator
            updates, or log a new issue with photo evidence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSubmittedReceipt(null);
              setActiveTab('report');
            }}
            className="cc-btn h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-md"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Report a Problem</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('track')}
            className="cc-btn h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md"
          >
            <ClipboardList className="w-3.5 h-3.5 text-slate-500" />
            <span>My Reports</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('observations')}
            className="cc-btn h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md"
          >
            <Compass className="w-3.5 h-3.5 text-slate-500" />
            <span>Explore Campus Issues</span>
          </button>
        </div>
      </div>

      {/* 4 Statistics Cards (Real Backend Data) */}
      {loadingComplaints ? (
        <StatsRowSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Reported Issues"
            value={complaints.length}
            hint="Submitted by your account"
            icon={FileText}
            tone="neutral"
          />
          <StatCard
            label="Pending Complaints"
            value={pendingCount}
            hint="Submitted or under review"
            icon={Clock}
            tone="amber"
          />
          <StatCard
            label="In Progress"
            value={inProgressCount}
            hint="Assigned to campus teams"
            icon={Wrench}
            tone="sky"
          />
          <StatCard
            label="Resolved"
            value={resolvedCount}
            hint="Verified & closed"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`h-9 inline-flex items-center gap-2 px-3.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
            activeTab === 'overview'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
          }`}
        >
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubmittedReceipt(null);
            setActiveTab('report');
          }}
          className={`cc-btn h-9 inline-flex items-center gap-2 px-3.5 text-xs sm:text-sm font-medium rounded-md ${
            activeTab === 'report'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
          }`}
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>Report a Problem</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('my-complaints')}
          className={`cc-btn h-9 inline-flex items-center gap-2 px-3.5 text-xs sm:text-sm font-medium rounded-md ${
            activeTab === 'my-complaints'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
          }`}
        >
          <span>My Reports ({complaints.length})</span>
        </button>
      </div>

      {/* TAB 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Recent Complaint Activity */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Recent Complaint Activity
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest status updates on your submitted issues
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('my-complaints')}
                className="group text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5 cc-arrow" />
              </button>
            </div>

            {loadingComplaints ? (
              <div className="p-5">
                <CardListSkeleton rows={2} />
              </div>
            ) : complaints.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No complaints submitted yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Report your first campus issue to start tracking its
                  resolution.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('report')}
                  className="mt-4 h-9 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-md transition-colors"
                >
                  Report an Issue
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {complaints.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-blue-700">
                          {c.referenceCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{c.category}</span>
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-slate-900 truncate">
                        {c.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{c.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono shrink-0">
                          {formatDateTime(c.updatedAt)}
                        </span>
                      </p>
                    </div>
                    <div className="shrink-0">
                      <StatusIndicator status={c.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Campus Issues */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Recent Campus Issues
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select any campus issue to pre-fill a report
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('observations')}
                className="group text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1"
              >
                <span>All ({observations.length})</span>
                <ArrowRight className="w-3.5 h-3.5 cc-arrow" />
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {observations.slice(0, 4).map((obs) => (
                <div
                  key={obs.id}
                  className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 text-[#0B1F3A] flex items-center justify-center shrink-0 mt-0.5">
                      <ObservationIcon icon={obs.icon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {obs.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {obs.locationHint}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectObservationToReport(obs);
                      setActiveTab('report');
                    }}
                    className="h-7 px-2.5 text-[11px] font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-blue-50 hover:text-blue-700 rounded transition-colors shrink-0"
                  >
                    Report
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Report an Issue */}
      {activeTab === 'report' && (
        <div className="max-w-3xl">
          {submittedReceipt ? (
            <div className="bg-white border border-emerald-200 rounded-lg p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    Complaint Submitted Successfully
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                    {submittedReceipt.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Your issue has been logged and assigned reference code{' '}
                    <span className="font-mono font-semibold text-[#0B1F3A]">
                      {submittedReceipt.referenceCode}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-md bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <p className="text-slate-500">Reference Code</p>
                  <p className="mt-0.5 font-mono font-semibold text-blue-700">
                    {submittedReceipt.referenceCode}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Category</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {submittedReceipt.category}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Current Status</p>
                  <div className="mt-0.5">
                    <StatusIndicator status={submittedReceipt.status} />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-md transition-colors"
                >
                  Track Complaint Progress
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedReceipt(null)}
                  className="h-9 px-4 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors"
                >
                  Report Another Issue
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
              <div className="pb-5 mb-6 border-b border-slate-200">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Report a Campus Issue
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Provide accurate location and problem details so campus
                  maintenance and IT teams can inspect and resolve the issue
                  promptly.
                </p>
              </div>

              {selectedIssueId !== 'other' &&
                (() => {
                  const activeObs = observations.find(
                    (o) => o.id === selectedIssueId,
                  );
                  if (!activeObs) return null;
                  return (
                    <div className="mb-5 p-3.5 rounded-md bg-blue-50 border border-blue-200 flex items-start justify-between gap-4">
                      <div className="text-xs text-blue-950">
                        <p className="font-semibold">
                          Selected Campus Issue #{activeObs.number}:{' '}
                          {activeObs.title}
                        </p>
                        <p className="mt-0.5 text-blue-800">
                          Suggested engineering fix:{' '}
                          {activeObs.suggestedImprovement}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => applySelectedIssue('other')}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0"
                      >
                        Switch to Other
                      </button>
                    </div>
                  );
                })()}

              {formError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-md bg-red-50 border border-red-200 text-xs font-medium text-red-800"
                >
                  {formError}
                </div>
              )}

              <form onSubmit={handleComplaintSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="complaint-issue-select"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Campus Issue Type
                  </label>
                  <select
                    id="complaint-issue-select"
                    value={selectedIssueId}
                    onChange={(e) => applySelectedIssue(e.target.value)}
                    className="cc-input w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {observations.map((obs) => (
                      <option key={obs.id} value={obs.id}>
                        #{String(obs.number).padStart(2, '0')} {obs.title} (
                        {obs.category})
                      </option>
                    ))}
                    <option value="other">
                      Other Campus Issue (Custom Problem)
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="complaint-category"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Issue Category
                    </label>
                    <select
                      id="complaint-category"
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as ObservationCategory)
                      }
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {OBSERVATION_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="complaint-location"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Campus Location
                    </label>
                    <input
                      id="complaint-location"
                      type="text"
                      required
                      list="campus-location-presets"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Ground Floor East Wing / Room 204"
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <datalist id="campus-location-presets">
                      {CAMPUS_LOCATION_SUGGESTIONS.map((loc) => (
                        <option key={loc} value={loc} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="complaint-title"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Issue Title
                  </label>
                  <input
                    id="complaint-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Brief, clear summary of the problem"
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="complaint-description"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Detailed Description
                  </label>
                  <textarea
                    id="complaint-description"
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what is happening, when you noticed it, and any safety or academic impact..."
                    className="w-full p-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {/* Optional Image Upload */}
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Evidence Photo (Optional · JPG, PNG, WebP)
                  </span>

                  {!imageData ? (
                    <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-md p-6 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-400 cursor-pointer transition-colors">
                      <ImagePlus className="w-5 h-5 text-blue-700 mb-1.5" />
                      <span className="text-xs font-semibold text-[#0B1F3A]">
                        Click to attach a photo from your device
                      </span>
                      <span className="text-[11px] text-slate-500 mt-0.5">
                        Maximum file size: 6 MB
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                  ) : (
                    <div className="border border-slate-200 rounded-md p-3 flex items-center justify-between gap-4 bg-slate-50">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={imageData}
                          alt="Uploaded complaint preview"
                          className="w-14 h-14 rounded object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {imageName || 'Attached Photo'}
                          </p>
                          <p className="text-[11px] text-emerald-700 flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Ready to attach</span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setImageData(undefined);
                          setImageName('');
                        }}
                        className="h-8 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-10 inline-flex items-center gap-2 px-5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-md transition-colors"
                  >
                    <FilePlus2 className="w-4 h-4" />
                    <span>
                      {submitting ? 'Submitting...' : 'Submit Complaint'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: My Submitted Complaints */}
      {activeTab === 'my-complaints' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatusFilter('All')}
                className={`h-8 px-3 text-xs font-medium rounded-md border transition-colors ${
                  statusFilter === 'All'
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                All ({complaints.length})
              </button>
              {COMPLAINT_STATUSES.map((st) => {
                const count = complaints.filter((c) => c.status === st).length;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`h-8 px-3 text-xs font-medium rounded-md border transition-colors ${
                      statusFilter === st
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                    }`}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search my complaints..."
                className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {loadingComplaints ? (
            <CardListSkeleton rows={3} />
          ) : filteredComplaints.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="font-display text-base font-semibold text-slate-900">
                {complaints.length === 0
                  ? 'You have not submitted any complaints yet'
                  : 'No complaints match your current filter'}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {complaints.length === 0
                  ? 'Submit your first campus issue report and track its progress here.'
                  : 'Clear the search or switch status filter to see your other complaints.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (complaints.length === 0) {
                    setActiveTab('report');
                  } else {
                    setStatusFilter('All');
                    setSearchTerm('');
                  }
                }}
                className="mt-4 h-9 px-4 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-blue-700 transition-colors"
              >
                {complaints.length === 0
                  ? 'Submit First Complaint'
                  : 'Show All Complaints'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredComplaints.map((c) => {
                const currentIdx = COMPLAINT_STATUSES.indexOf(c.status);
                return (
                  <article
                    key={c.id}
                    className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-blue-700">
                            {c.referenceCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{c.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>Submitted {formatDateTime(c.createdAt)}</span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                          {c.title}
                        </h3>
                      </div>
                      <StatusIndicator status={c.status} />
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {c.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{c.location}</span>
                      </span>
                      <span>Last updated: {formatDateTime(c.updatedAt)}</span>
                    </div>

                    {c.imageData && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setPreviewImage(c.imageData!)}
                          className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 hover:text-blue-900"
                        >
                          <img
                            src={c.imageData}
                            alt="Complaint attachment thumbnail"
                            className="w-12 h-12 rounded object-cover border border-slate-200"
                          />
                          <span>View Attached Photo</span>
                        </button>
                      </div>
                    )}

                    {/* 4-Step Progress Bar */}
                    <div className="pt-1">
                      <div className="grid grid-cols-4 gap-2">
                        {COMPLAINT_STATUSES.map((step, idx) => {
                          const completed = idx <= currentIdx;
                          return (
                            <div key={step} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full ${
                                  completed ? 'bg-blue-700' : 'bg-slate-200'
                                }`}
                              />
                              <p
                                className={`text-[11px] truncate ${
                                  completed
                                    ? 'text-slate-900 font-semibold'
                                    : 'text-slate-400 font-medium'
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {c.adminResponse && (
                      <div className="p-3.5 rounded-md bg-blue-50/60 border border-blue-200/80">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A] mb-1">
                          <MessageSquareText className="w-3.5 h-3.5 text-blue-700" />
                          <span>
                            Administrator Response
                            {c.respondedBy ? ` · ${c.respondedBy}` : ''}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {c.adminResponse}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title="Complaint Evidence Photo"
        maxWidthClass="max-w-2xl"
      >
        {previewImage && (
          <div className="p-4 bg-slate-50">
            <img
              src={previewImage}
              alt="Full complaint evidence"
              className="w-full max-h-[75vh] object-contain rounded-md"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
