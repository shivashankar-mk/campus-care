import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Compass,
  Edit3,
  FileText,
  LayoutList,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Wrench,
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
import { Modal } from './ui/Modal.tsx';
import { CardListSkeleton, StatsRowSkeleton } from './ui/Skeleton.tsx';
import { StatCard } from './ui/StatCard.tsx';

interface AdminDashboardProps {
  user: UserProfile | null;
  observations: CampusObservation[];
  onAuthSuccess: (user: UserProfile) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

type AdminTab = 'overview' | 'complaints' | 'observations';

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
  onNotify,
  onDataChanged,
}: AdminDashboardProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  // Complaint filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>(
    'All',
  );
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
  }, [isAdmin, user?.id, onNotify]);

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

  const categoryBreakdown = useMemo(() => {
    const counts = OBSERVATION_CATEGORIES.map((cat) => ({
      category: cat,
      count: complaints.filter((c) => c.category === cat).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount };
  }, [complaints]);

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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 bg-[#0B1F3A] text-white p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-sky-300">
                Administration Portal
              </p>
              <h1 className="mt-2 font-display text-xl font-bold">
                Campus Operations Desk
              </h1>
              <p className="mt-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                Authorized campus administrators can review all submitted
                student complaints, inspect attached photos, update status
                stages, post responses, and manage campus observations.
              </p>
              {user?.role === 'student' && (
                <div className="mt-5 p-3 rounded-md bg-amber-950/60 border border-amber-400/30 text-xs text-amber-100">
                  You are currently signed in as a Student. Use an administrator
                  account to access the Admin Dashboard.
                </div>
              )}
            </div>

            <div className="mt-8 pt-5 border-t border-white/15 space-y-2.5">
              <p className="text-xs font-semibold text-sky-200">
                Demo Administrator Account
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleDemoAdminLogin}
                className="w-full text-left p-3 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
              >
                <p className="text-xs font-semibold text-white">
                  Shiva · Campus Operations Desk
                </p>
                <p className="text-[11px] text-sky-200 mt-0.5">
                  Click for instant demo sign-in
                </p>
              </button>
            </div>
          </div>

          <div className="md:col-span-7 p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A] mb-1">
              Administrator Sign In
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Enter your administrator email and password.
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-xs font-medium text-red-800"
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
                  className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                  className="w-full h-10 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-10 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-md transition-colors"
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
  const pendingQueue = complaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'Under Review',
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            <span className="font-semibold text-blue-700">
              Administrator Operations
            </span>
            <span aria-hidden="true">·</span>
            <span>{user.department}</span>
          </div>
          <h1 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#0B1F3A]">
            Operations Console · {user.name}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Triage student complaints, update resolution statuses, publish
            official responses, and maintain the campus observation registry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('complaints')}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-md transition-colors"
          >
            <LayoutList className="w-3.5 h-3.5" />
            <span>Triage Queue ({openReviewCount})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('observations');
              openNewObservationForm();
            }}
            className="cc-btn h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Campus Issue</span>
          </button>
        </div>
      </div>

      {/* Overview KPIs */}
      {loadingComplaints ? (
        <StatsRowSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Complaints"
            value={totalComplaints}
            hint="All student submissions"
            icon={FileText}
            tone="neutral"
          />
          <StatCard
            label="Pending Review"
            value={openReviewCount}
            hint="Submitted or under review"
            icon={Clock}
            tone="amber"
          />
          <StatCard
            label="In Progress"
            value={inProgressCount}
            hint="Active maintenance work"
            icon={Wrench}
            tone="sky"
          />
          <StatCard
            label="Resolved"
            value={resolvedCount}
            hint="Completed & verified"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>
      )}

      {/* Tabs */}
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
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Operational Overview</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('complaints')}
          className={`h-9 inline-flex items-center gap-2 px-3.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
            activeTab === 'complaints'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
          }`}
        >
          <LayoutList className="w-3.5 h-3.5" />
          <span>Complaint Management ({totalComplaints})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('observations')}
          className={`cc-btn h-9 inline-flex items-center gap-2 px-3.5 text-xs sm:text-sm font-medium rounded-md ${
            activeTab === 'observations'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Issue Management ({observations.length})</span>
        </button>
      </div>

      {/* TAB 1: Operational Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Pending Issues Requiring Action */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Pending Issues &amp; Recent Submissions
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complaints awaiting initial review or assignment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('complaints')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                Open Queue
              </button>
            </div>

            {loadingComplaints ? (
              <div className="p-5">
                <CardListSkeleton rows={3} />
              </div>
            ) : pendingQueue.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  All complaints are triaged
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  No complaints are currently waiting in Submitted or Under
                  Review status.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {pendingQueue.slice(0, 6).map((c) => (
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
                        <span>{c.studentName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{c.studentUsn}</span>
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-slate-900 truncate">
                        {c.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {c.category} · {c.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <StatusIndicator status={c.status} />
                      <button
                        type="button"
                        onClick={() => {
                          selectComplaintForReview(c);
                          setActiveTab('complaints');
                        }}
                        className="h-8 px-3 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-blue-50 hover:text-blue-700 rounded-md transition-colors"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Category Distribution Visualization */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Complaints by Category
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live distribution across campus operational areas
              </p>
            </div>

            <div className="space-y-3">
              {categoryBreakdown.counts.map((item) => {
                const pct = Math.round(
                  (item.count / categoryBreakdown.maxCount) * 100,
                );
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {item.category}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0B1F3A] transition-all duration-300"
                        style={{ width: `${item.count === 0 ? 0 : Math.max(8, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Manage Complaints */}
      {activeTab === 'complaints' && (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Ref ID, student name, USN, title, or location..."
                className="w-full h-9 pl-9 pr-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as ComplaintStatus | 'All')
                }
                className="h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                className="h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
            <CardListSkeleton rows={4} />
          ) : filteredComplaints.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="font-display text-base font-semibold text-slate-900">
                No complaints match your search or filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('All');
                  setCategoryFilter('All');
                }}
                className="mt-4 h-9 px-4 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left List */}
              <div className="lg:col-span-7 space-y-2.5">
                {filteredComplaints.map((c) => {
                  const isSelected = selectedComplaint?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectComplaintForReview(c)}
                      className={`w-full text-left p-4 rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-blue-50/60 border-blue-600 ring-1 ring-blue-600'
                          : 'bg-white border-slate-200 hover:border-slate-300'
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
                          <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                            {c.title}
                          </h3>
                        </div>
                        <StatusIndicator status={c.status} />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {c.location}
                        </span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {formatDateTime(c.createdAt)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Review & Response Drawer */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 lg:sticky lg:top-20">
                {selectedComplaint ? (
                  <form
                    onSubmit={handleSaveComplaintUpdate}
                    className="space-y-4"
                  >
                    <div className="pb-4 border-b border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700">
                          {selectedComplaint.referenceCode}
                        </span>
                        <StatusIndicator status={selectedComplaint.status} />
                      </div>
                      <h2 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                        {selectedComplaint.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        {selectedComplaint.studentName} (
                        {selectedComplaint.studentUsn}) ·{' '}
                        {selectedComplaint.studentEmail}
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                      <p className="text-xs font-semibold text-slate-500">
                        Location: {selectedComplaint.location}
                      </p>
                      <p className="leading-relaxed">
                        {selectedComplaint.description}
                      </p>
                    </div>

                    {selectedComplaint.imageData && (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-1.5">
                          Uploaded Evidence Image
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage(selectedComplaint.imageData!)
                          }
                          className="block w-full rounded-md overflow-hidden border border-slate-200 hover:opacity-95 transition-opacity"
                        >
                          <img
                            src={selectedComplaint.imageData}
                            alt="Student complaint attachment"
                            className="w-full max-h-48 object-cover"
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
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                        className="w-full p-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingComplaint}
                      className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 disabled:opacity-60 rounded-md transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {savingComplaint
                          ? 'Saving...'
                          : 'Save Status & Response'}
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

      {/* TAB 3: Manage Campus Observations */}
      {activeTab === 'observations' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Campus Issue Registry
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Add new campus issues or refine descriptions and suggested
                improvements shown on the public directory.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewObservationForm}
              className="cc-btn h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-md self-start sm:self-auto shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Campus Issue</span>
            </button>
          </div>

          {obsFormOpen && (
            <form
              onSubmit={handleSaveObservation}
              className="bg-white border border-blue-200 rounded-lg p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">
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
                  <X className="w-4 h-4" />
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
                    className="w-full h-9 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                  className="w-full h-9 px-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full p-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full p-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setObsFormOpen(false)}
                  className="h-9 px-4 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingObs}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-md"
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

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {observations.map((obs) => (
              <div
                key={obs.id}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 text-[#0B1F3A] flex items-center justify-center shrink-0 mt-0.5">
                    <ObservationIcon icon={obs.icon} className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-blue-700">
                        #{String(obs.number).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{obs.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{obs.locationHint}</span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 mt-0.5">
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
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteId === obs.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteObservation(obs.id)}
                        className="h-8 px-3 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 px-2.5 text-xs font-semibold text-slate-600 bg-slate-100 rounded-md"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(obs.id)}
                      className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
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
