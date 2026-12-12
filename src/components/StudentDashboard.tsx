import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  FilePlus2,
  ImagePlus,
  LogOut,
  MapPin,
  MessageSquareText,
  Search,
  Trash2,
  UserCheck,
  X,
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
import { formatDateTime, StatusIndicator } from './Icons.tsx';
import { ObservationsSection } from './ObservationsSection.tsx';

interface StudentDashboardProps {
  user: UserProfile | null;
  observations: CampusObservation[];
  prefilledObservation: CampusObservation | null;
  onClearPrefill: () => void;
  onAuthSuccess: (user: UserProfile) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onComplaintsChanged: () => void;
  onSelectObservationToReport: (obs: CampusObservation) => void;
}

type StudentTab = 'submit' | 'my-complaints' | 'observations';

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
  onClearPrefill,
  onAuthSuccess,
  onLogout,
  onNotify,
  onComplaintsChanged,
  onSelectObservationToReport,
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
  const [activeTab, setActiveTab] = useState<StudentTab>('submit');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  // Complaint form state
  const [category, setCategory] = useState<ObservationCategory>('Infrastructure');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageData, setImageData] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Complaint list filters & image preview modal
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const isStudent = user?.role === 'student';

  useEffect(() => {
    if (prefilledObservation) {
      setCategory(prefilledObservation.category);
      setTitle(`${prefilledObservation.title} — Issue Report`);
      setLocation(prefilledObservation.locationHint);
      setDescription(
        `Observed issue related to ${prefilledObservation.title}: ${prefilledObservation.description}`,
      );
      setActiveTab('submit');
    }
  }, [prefilledObservation]);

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
  }, [isStudent, user?.id]);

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

  const handleDemoStudentLogin = async (
    email: string,
    password: string,
  ) => {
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
      onNotify('success', `Account created! Welcome to Campus Care, ${res.user.name}.`);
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
      setFormError('Please specify the campus location (building, floor, or room).');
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
        observationId: prefilledObservation?.id,
        imageData,
      });

      setComplaints((prev) => [created, ...prev]);
      setTitle('');
      setLocation('');
      setDescription('');
      setImageData(undefined);
      setImageName('');
      onClearPrefill();
      onComplaintsChanged();
      onNotify(
        'success',
        `Complaint ${created.referenceCode} submitted and saved locally.`,
      );
      setActiveTab('my-complaints');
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Demonstration Context Panel */}
          <div className="lg:col-span-5 bg-[#0B1F3A] text-white p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-sky-300 tracking-wide">
                Student Portal · Demonstration Login
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold leading-snug">
                Report &amp; Track Campus Issues
              </h1>
              <p className="mt-3 text-sm text-slate-200 leading-relaxed">
                Sign in or create a student account to submit new complaints,
                attach optional photos, and follow administrator responses on
                your personal tickets.
              </p>

              {prefilledObservation && (
                <div className="mt-5 p-3.5 rounded-xl bg-blue-900/60 border border-blue-400/30 text-xs text-sky-100">
                  Selected observation:{' '}
                  <strong className="text-white">
                    {prefilledObservation.title}
                  </strong>
                  . Sign in to submit your complaint right away.
                </div>
              )}

              {user?.role === 'admin' && (
                <div className="mt-5 p-3.5 rounded-xl bg-amber-950/60 border border-amber-400/30 text-xs text-amber-100">
                  You are currently signed in as an Administrator. Sign in with a
                  student account below to test the Student Dashboard.
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 space-y-3">
              <p className="text-xs font-semibold text-sky-200">
                Quick Demo Student Accounts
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
                className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
              >
                <p className="text-xs font-semibold text-white">
                  Shivashankar
                </p>
              </button>

              <p className="text-xs text-slate-300 leading-relaxed pt-1">
                Note: Demonstration portal for academic evaluation. Complaints
                are saved locally and are not sent to college officials.
              </p>
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="lg:col-span-7 p-8">
            <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl w-fit mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  authMode === 'login'
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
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
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  authMode === 'register'
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register New Student
              </button>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800"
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
                    placeholder="Enter college email"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {authLoading ? 'Signing in...' : 'Sign In to Student Dashboard'}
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
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {authLoading ? 'Creating Account...' : 'Create Student Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const activeCount = complaints.filter((c) => c.status !== 'Resolved').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Student Profile Header */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-sky-200">
            <UserCheck className="w-4 h-4 text-sky-300" />
            <span>Student Dashboard</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{user.usn}</span>
            <span aria-hidden="true">·</span>
            <span>{user.department}</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Demonstration mode: Your complaints are saved locally and visible
            only to your student account and campus administrators.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg transition-colors self-start md:self-auto shrink-0"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Personal Metrics */}
      <div className="bg-white border border-slate-200 rounded-2xl grid grid-cols-3 divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">My Total Complaints</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0B1F3A]">
            {complaints.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active / In Progress</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-blue-700">
            {activeCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Resolved</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-emerald-700">
            {resolvedCount}
          </p>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('submit')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
            activeTab === 'submit'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0B1F3A]'
          }`}
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Submit a Complaint</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('my-complaints')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
            activeTab === 'my-complaints'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0B1F3A]'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>My Submitted Complaints ({complaints.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('observations')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
            activeTab === 'observations'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0B1F3A]'
          }`}
        >
          <span>View All Campus Observations ({observations.length})</span>
        </button>
      </div>

      {/* Tab 1: Submit New Complaint */}
      {activeTab === 'submit' && (
        <div className="max-w-3xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              Submit a Campus Complaint
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Provide accurate location and problem details so campus teams can
              review and respond promptly.
            </p>
          </div>

          {prefilledObservation && (
            <div className="mb-6 p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-start justify-between gap-4">
              <div className="text-xs text-blue-950">
                <p className="font-semibold">
                  Pre-filled from Observation #{prefilledObservation.number}:{' '}
                  {prefilledObservation.title}
                </p>
                <p className="mt-1 text-blue-800">
                  Suggested fix: {prefilledObservation.suggestedImprovement}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClearPrefill();
                  setTitle('');
                  setLocation('');
                  setDescription('');
                }}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0"
              >
                Clear
              </button>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleComplaintSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="complaint-category"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Complaint Category
                </label>
                <select
                  id="complaint-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ObservationCategory)
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Ground Floor East Wing / Room 204"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="complaint-title"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Complaint Title
              </label>
              <input
                id="complaint-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief summary of the problem"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Optional Image Upload */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Optional Evidence Photo (JPG, PNG, WebP)
              </span>

              {!imageData ? (
                <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl p-6 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-400 cursor-pointer transition-colors">
                  <ImagePlus className="w-6 h-6 text-blue-700 mb-2" />
                  <span className="text-xs font-semibold text-[#0B1F3A]">
                    Click to attach a photo from your device
                  </span>
                  <span className="text-xs text-slate-500 mt-1">
                    Optional · Maximum 6 MB
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-4 bg-slate-50">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={imageData}
                      alt="Uploaded complaint preview"
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0B1F3A] truncate">
                        {imageName || 'Attached Photo'}
                      </p>
                      <p className="text-xs text-emerald-700 flex items-center gap-1 mt-0.5">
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-xl transition-colors"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: My Submitted Complaints */}
      {activeTab === 'my-complaints' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter('All')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  statusFilter === 'All'
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-600 border-slate-200 hover:text-[#0B1F3A]'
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
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                      statusFilter === st
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search my complaints..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {loadingComplaints ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              Loading your complaints...
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#0B1F3A]">
                {complaints.length === 0
                  ? 'You have not submitted any complaints yet'
                  : 'No complaints match your current filter'}
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                {complaints.length === 0
                  ? 'Submit your first campus issue report and track its progress here.'
                  : 'Clear the search or switch status filter to see your other complaints.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (complaints.length === 0) {
                    setActiveTab('submit');
                  } else {
                    setStatusFilter('All');
                    setSearchTerm('');
                  }
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-blue-700 transition-colors"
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
                    className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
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
                        <h3 className="mt-1.5 font-display text-lg font-bold text-[#0B1F3A]">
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
                            className="w-14 h-14 rounded-lg object-cover border border-slate-200"
                          />
                          <span>View Attached Photo</span>
                        </button>
                      </div>
                    )}

                    {/* 4-Step Progress Bar */}
                    <div className="pt-2">
                      <div className="grid grid-cols-4 gap-2">
                        {COMPLAINT_STATUSES.map((step, idx) => {
                          const completed = idx <= currentIdx;
                          return (
                            <div key={step} className="space-y-1.5">
                              <div
                                className={`h-1.5 rounded-full ${
                                  completed ? 'bg-blue-700' : 'bg-slate-200'
                                }`}
                              />
                              <p
                                className={`text-[11px] font-medium truncate ${
                                  completed
                                    ? 'text-[#0B1F3A] font-semibold'
                                    : 'text-slate-400'
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Admin Response */}
                    {c.adminResponse && (
                      <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A] mb-1">
                          <MessageSquareText className="w-4 h-4 text-blue-700" />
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

      {/* Tab 3: All Campus Observations inside Student Dashboard */}
      {activeTab === 'observations' && (
        <div className="-mx-4 sm:-mx-6 lg:-mx-8">
          <ObservationsSection
            observations={observations}
            onReportObservation={(obs) => {
              onSelectObservationToReport(obs);
              setActiveTab('submit');
            }}
          />
        </div>
      )}

      {/* Full Image Preview Modal */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImage}
              alt="Full complaint evidence"
              className="w-full max-h-[75vh] object-contain bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
