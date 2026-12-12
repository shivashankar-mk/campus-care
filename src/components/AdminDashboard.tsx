import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  LayoutList,
  LogOut,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { COMPLAINT_STATUSES, OBSERVATION_CATEGORIES } from '../data/seedData.ts';
import {
  createObservation,
  deleteObservation,
  fetchComplaints,
  loginUser,
  updateComplaint,
  updateObservation,
} from '../lib/api.ts';
import type {
  CampusObservation,
  Complaint,
  ComplaintStatus,
  ObservationCategory,
  ObservationIconKey,
  UserProfile,
} from '../types.ts';
import { formatDateTime, ObservationIcon, StatusIndicator } from './Icons.tsx';

interface AdminDashboardProps {
  user: UserProfile | null;
  observations: CampusObservation[];
  onAuthSuccess: (user: UserProfile) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

type AdminTab = 'complaints' | 'observations';

const ICON_OPTIONS: { value: ObservationIconKey; label: string }[] = [
  { value: 'droplets', label: 'Water / Plumbing' },
  { value: 'wallpaper', label: 'Walls / Interior' },
  { value: 'wifi', label: 'Wi-Fi / Network' },
  { value: 'trophy', label: 'Playground / Sports' },
  { value: 'projector', label: 'Classroom / AV' },
  { value: 'bus', label: 'Transport / Bus' },
  { value: 'trash', label: 'Waste / Dustbins' },
  { value: 'utensils', label: 'Cafeteria / Hygiene' },
  { value: 'alert', label: 'Safety / Hazard' },
  { value: 'armchair', label: 'Seating / Benches' },
  { value: 'building', label: 'General Campus' },
];

export function AdminDashboard({
  user,
  observations,
  onAuthSuccess,
  onLogout,
  onNotify,
  onDataChanged,
}: AdminDashboardProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('complaints');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  // Complaint filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<
    ObservationCategory | 'All'
  >('All');

  // Selected complaint for review
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(
    null,
  );
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('Submitted');
  const [editResponse, setEditResponse] = useState('');
  const [savingComplaint, setSavingComplaint] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Observation Management state
  const [obsFormOpen, setObsFormOpen] = useState(false);
  const [editingObs, setEditingObs] = useState<CampusObservation | null>(null);
  const [obsTitle, setObsTitle] = useState('');
  const [obsCategory, setObsCategory] =
    useState<ObservationCategory>('Infrastructure');
  const [obsIcon, setObsIcon] = useState<ObservationIconKey>('building');
  const [obsLocation, setObsLocation] = useState('');
  const [obsDescription, setObsDescription] = useState('');
  const [obsSuggestion, setObsSuggestion] = useState('');
  const [savingObs, setSavingObs] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) {
      setComplaints([]);
      setSelectedComplaint(null);
      return;
    }
    let cancelled = false;
    setLoadingComplaints(true);
    fetchComplaints()
      .then((list) => {
        if (!cancelled) {
          setComplaints(list);
          if (list.length > 0 && !selectedComplaint) {
            setSelectedComplaint(list[0]);
            setEditStatus(list[0].status);
            setEditResponse(list[0].adminResponse || '');
          }
        }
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
  }, [isAdmin, user?.id]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchCategory =
        categoryFilter === 'All' || c.category === categoryFilter;
      const matchQuery =
        q === '' ||
        c.referenceCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.studentUsn.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q);
      return matchStatus && matchCategory && matchQuery;
    });
  }, [complaints, searchQuery, statusFilter, categoryFilter]);

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password) {
      setAuthError('Administrator email and password are required.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await loginUser({
        email: email.trim(),
        password,
        expectedRole: 'admin',
      });
      onAuthSuccess(res.user);
      onNotify('success', `Signed in as Administrator ${res.user.name}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoAdminLogin = async () => {
    setAuthError('');
    setEmail('admin@jainuniversity.ac.in');
    setPassword('admin123');
    setAuthLoading(true);
    try {
      const res = await loginUser({
        email: 'admin@jainuniversity.ac.in',
        password: 'admin123',
        expectedRole: 'admin',
      });
      onAuthSuccess(res.user);
      onNotify('success', `Signed in as ${res.user.name}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const selectComplaintForReview = (c: Complaint) => {
    setSelectedComplaint(c);
    setEditStatus(c.status);
    setEditResponse(c.adminResponse || '');
  };

  const handleSaveComplaintUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    setSavingComplaint(true);
    try {
      const updated = await updateComplaint(selectedComplaint.id, {
        status: editStatus,
        adminResponse: editResponse,
      });
      setComplaints((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedComplaint(updated);
      onDataChanged();
      onNotify(
        'success',
        `Updated ${updated.referenceCode} to "${updated.status}".`,
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to update complaint.',
      );
    } finally {
      setSavingComplaint(false);
    }
  };

  const openNewObservationForm = () => {
    setEditingObs(null);
    setObsTitle('');
    setObsCategory('Infrastructure');
    setObsIcon('building');
    setObsLocation('');
    setObsDescription('');
    setObsSuggestion('');
    setObsFormOpen(true);
  };

  const openEditObservationForm = (obs: CampusObservation) => {
    setEditingObs(obs);
    setObsTitle(obs.title);
    setObsCategory(obs.category);
    setObsIcon(obs.icon);
    setObsLocation(obs.locationHint);
    setObsDescription(obs.description);
    setObsSuggestion(obs.suggestedImprovement);
    setObsFormOpen(true);
  };

  const handleSaveObservation = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !obsTitle.trim() ||
      !obsDescription.trim() ||
      !obsSuggestion.trim()
    ) {
      onNotify('error', 'Please complete all required observation fields.');
      return;
    }

    setSavingObs(true);
    try {
      if (editingObs) {
        await updateObservation(editingObs.id, {
          title: obsTitle.trim(),
          category: obsCategory,
          icon: obsIcon,
          locationHint: obsLocation.trim() || 'Main Campus',
          description: obsDescription.trim(),
          suggestedImprovement: obsSuggestion.trim(),
        });
        onNotify('success', `Updated observation "${obsTitle.trim()}".`);
      } else {
        await createObservation({
          title: obsTitle.trim(),
          category: obsCategory,
          icon: obsIcon,
          locationHint: obsLocation.trim() || 'Main Campus',
          description: obsDescription.trim(),
          suggestedImprovement: obsSuggestion.trim(),
        });
        onNotify('success', `Added new observation "${obsTitle.trim()}".`);
      }
      setObsFormOpen(false);
      onDataChanged();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to save observation.',
      );
    } finally {
      setSavingObs(false);
    }
  };

  const handleDeleteObservation = async (id: string) => {
    try {
      await deleteObservation(id);
      setConfirmDeleteId(null);
      onDataChanged();
      onNotify('success', 'Campus observation removed.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to delete observation.',
      );
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 bg-[#0B1F3A] text-white p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-sky-300">
                Administration Portal
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold">
                Campus Operations Desk
              </h1>
              <p className="mt-3 text-sm text-slate-200 leading-relaxed">
                Authorized campus administrators can review all submitted
                student complaints, inspect attached photos, update status
                stages, post responses, and manage campus observations.
              </p>
              {user?.role === 'student' && (
                <div className="mt-5 p-3.5 rounded-xl bg-amber-950/60 border border-amber-400/30 text-xs text-amber-100">
                  You are currently signed in as a Student. Use an administrator
                  account to access the Admin Dashboard.
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 space-y-3">
              <p className="text-xs font-semibold text-sky-200">
                Demo Administrator Credentials
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleDemoAdminLogin}
                className="w-full text-left p-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
              >
                <p className="text-xs font-semibold text-white">
                  Dr. Rajesh Kulkarni · Campus Admin
                </p>
                <p className="text-xs text-sky-200 font-mono mt-0.5">
                  admin@jainuniversity.ac.in
                </p>
                <p className="text-[11px] text-slate-300 mt-1">
                  Click to sign in with demo admin credentials
                </p>
              </button>
            </div>
          </div>

          <div className="md:col-span-7 p-8">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A] mb-1">
              Administrator Sign In
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Enter your administrator email and password.
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@jainuniversity.ac.in"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password (demo: admin123)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
              >
                {authLoading ? 'Signing in...' : 'Sign In to Admin Dashboard'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const totalComplaints = complaints.length;
  const openReviewCount = complaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'Under Review',
  ).length;
  const inProgressCount = complaints.filter(
    (c) => c.status === 'In Progress',
  ).length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-sky-200">
            <ShieldCheck className="w-4 h-4 text-sky-300" />
            <span>Administrator Dashboard</span>
            <span aria-hidden="true">·</span>
            <span>{user.department}</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold">
            {user.name}
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Review student complaints, assign resolution statuses, respond to
            students, and maintain campus observations.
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

      {/* Overview KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Complaints</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0B1F3A]">
            {totalComplaints}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Submitted / Under Review
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-amber-700">
            {openReviewCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">In Progress</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-blue-700">
            {inProgressCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Resolved Complaints
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-emerald-700">
            {resolvedCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('complaints')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
            activeTab === 'complaints'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0B1F3A]'
          }`}
        >
          <LayoutList className="w-4 h-4" />
          <span>Manage Complaints ({totalComplaints})</span>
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
          <span>Manage Campus Observations ({observations.length})</span>
        </button>
      </div>

      {/* Tab 1: Manage Complaints */}
      {activeTab === 'complaints' && (
        <div className="space-y-6">
          {/* Search & Filters */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Ref ID, student name, USN, title, or location..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as ComplaintStatus | 'All')
                }
                className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Statuses</option>
                {COMPLAINT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as ObservationCategory | 'All',
                  )
                }
                className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Categories</option>
                {OBSERVATION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingComplaints ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              Loading submitted complaints...
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#0B1F3A]">
                No complaints match your search or filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('All');
                  setCategoryFilter('All');
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left List */}
              <div className="lg:col-span-7 space-y-3">
                {filteredComplaints.map((c) => {
                  const isSelected = selectedComplaint?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectComplaintForReview(c)}
                      className={`w-full text-left p-5 rounded-2xl border transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70 border-blue-600'
                          : 'bg-white border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                            <span className="font-mono font-semibold text-blue-700">
                              {c.referenceCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{c.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {c.studentName} ({c.studentUsn})
                            </span>
                          </div>
                          <h3 className="mt-1 font-display text-base font-bold text-[#0B1F3A]">
                            {c.title}
                          </h3>
                        </div>
                        <StatusIndicator status={c.status} />
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {c.location}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatDateTime(c.createdAt)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Review & Response Drawer */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 lg:sticky lg:top-24">
                {selectedComplaint ? (
                  <form
                    onSubmit={handleSaveComplaintUpdate}
                    className="space-y-5"
                  >
                    <div className="pb-4 border-b border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700">
                          {selectedComplaint.referenceCode}
                        </span>
                        <StatusIndicator status={selectedComplaint.status} />
                      </div>
                      <h2 className="mt-2 font-display text-lg font-bold text-[#0B1F3A]">
                        {selectedComplaint.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Submitted by {selectedComplaint.studentName} (
                        {selectedComplaint.studentUsn}) ·{' '}
                        {selectedComplaint.studentEmail}
                      </p>
                    </div>

                    <div className="space-y-2 text-sm text-slate-700">
                      <p className="text-xs font-semibold text-slate-500">
                        Location: {selectedComplaint.location}
                      </p>
                      <p className="leading-relaxed">
                        {selectedComplaint.description}
                      </p>
                    </div>

                    {selectedComplaint.imageData && (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-2">
                          Uploaded Evidence Image
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage(selectedComplaint.imageData!)
                          }
                          className="block w-full rounded-xl overflow-hidden border border-slate-200 hover:opacity-95 transition-opacity"
                        >
                          <img
                            src={selectedComplaint.imageData}
                            alt="Student complaint attachment"
                            className="w-full max-h-52 object-cover"
                          />
                        </button>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="admin-status-select"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Update Complaint Status
                      </label>
                      <select
                        id="admin-status-select"
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value as ComplaintStatus)
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {COMPLAINT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-response-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Administrator Response to Student
                      </label>
                      <textarea
                        id="admin-response-input"
                        rows={4}
                        value={editResponse}
                        onChange={(e) => setEditResponse(e.target.value)}
                        placeholder="Enter inspection findings, maintenance schedule, or resolution confirmation..."
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingComplaint}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-xl transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {savingComplaint ? 'Saving...' : 'Save Status & Response'}
                      </span>
                    </button>
                  </form>
                ) : (
                  <p className="text-sm text-slate-500 text-center py-8">
                    Select a complaint on the left to inspect details and post
                    an update.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Manage Campus Observations */}
      {activeTab === 'observations' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                Campus Observations Registry
              </h2>
              <p className="text-sm text-slate-600">
                Add new observations or refine descriptions and suggested
                improvements shown on the public portal.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewObservationForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-xl transition-colors self-start sm:self-auto shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Campus Observation</span>
            </button>
          </div>

          {obsFormOpen && (
            <form
              onSubmit={handleSaveObservation}
              className="bg-white border border-blue-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {editingObs
                    ? `Edit Observation #${editingObs.number}`
                    : 'Add New Campus Observation'}
                </h3>
                <button
                  type="button"
                  onClick={() => setObsFormOpen(false)}
                  className="text-slate-400 hover:text-slate-700 p-1"
                  aria-label="Close observation form"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Observation Title
                  </label>
                  <input
                    type="text"
                    required
                    value={obsTitle}
                    onChange={(e) => setObsTitle(e.target.value)}
                    placeholder="e.g., Drinking Water Cooler Maintenance"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={obsCategory}
                    onChange={(e) =>
                      setObsCategory(e.target.value as ObservationCategory)
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {OBSERVATION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Icon Type
                  </label>
                  <select
                    value={obsIcon}
                    onChange={(e) =>
                      setObsIcon(e.target.value as ObservationIconKey)
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Location Hint
                </label>
                <input
                  type="text"
                  value={obsLocation}
                  onChange={(e) => setObsLocation(e.target.value)}
                  placeholder="e.g., First Floor Academic Corridor"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Observation Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={obsDescription}
                    onChange={(e) => setObsDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Suggested Improvement
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={obsSuggestion}
                    onChange={(e) => setObsSuggestion(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setObsFormOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingObs}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-lg"
                >
                  {savingObs
                    ? 'Saving...'
                    : editingObs
                      ? 'Save Changes'
                      : 'Create Observation'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200">
            {observations.map((obs) => (
              <div
                key={obs.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                    <ObservationIcon icon={obs.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-mono font-semibold text-blue-700">
                        #{String(obs.number).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{obs.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{obs.locationHint}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0B1F3A] mt-0.5">
                      {obs.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                      {obs.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => openEditObservationForm(obs)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteId === obs.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteObservation(obs.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(obs.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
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
