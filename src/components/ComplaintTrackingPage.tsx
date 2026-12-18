import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  FilePlus2,
  MapPin,
  MessageSquareText,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { COMPLAINT_STATUSES } from '../data/seedData.ts';
import { fetchComplaints } from '../lib/api.ts';
import type { Complaint, ComplaintStatus, UserProfile } from '../types.ts';
import type { PageView } from './AppShell.tsx';
import { formatDateTime, StatusIndicator } from './Icons.tsx';
import { Modal } from './ui/Modal.tsx';
import { CardListSkeleton } from './ui/Skeleton.tsx';

interface ComplaintTrackingPageProps {
  user: UserProfile | null;
  onNavigate: (page: PageView) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function ComplaintTrackingPage({
  user,
  onNavigate,
  onNotify,
}: ComplaintTrackingPageProps) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>(
    'All',
  );
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'student') {
      setComplaints([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchComplaints()
      .then((list) => {
        if (!cancelled) setComplaints(list);
      })
      .catch((err: Error) => {
        if (!cancelled) onNotify('error', err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, onNotify]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesQuery =
        q === '' ||
        c.referenceCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        (c.adminResponse && c.adminResponse.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [complaints, query, statusFilter]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 text-[#0B1F3A] flex items-center justify-center mx-auto mb-4">
            <Clock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#0B1F3A]">
            Complaint Status Tracking
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            For student privacy, complaint histories and administrator
            responses are visible only to the student who submitted them. Sign
            in to the Student Portal to track your tickets.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('student')}
              className="h-9 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132E54] rounded-md transition-colors"
            >
              Sign In via Student Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="h-9 px-4 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors"
            >
              Administrator Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user.role === 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-blue-700 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-[#0B1F3A]">
            Signed In as Campus Administrator
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This view displays personal student complaint histories. Use the
            Admin Dashboard to review, filter, and respond to all student
            complaints across campus.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="mt-5 h-9 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132E54] rounded-md transition-colors"
          >
            Go to Admin Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            {user.name} · <span className="font-mono">{user.usn}</span>
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">
            My Reports &amp; Timeline
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect current status stages, submission timestamps, and official
            administrator responses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="cc-btn h-9 inline-flex items-center gap-2 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132E54] rounded-md self-start md:self-auto shrink-0"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>Report a Problem</span>
        </button>
      </div>

      {/* Filters */}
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

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Ref ID (e.g., CC-2026-001)..."
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Complaint Cards */}
      {loading ? (
        <CardListSkeleton rows={3} />
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            {complaints.length === 0
              ? 'No complaints found in your history'
              : 'No complaints match your search or filter'}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {complaints.length === 0
              ? 'Once you submit a complaint, every status update will appear here.'
              : 'Try resetting your search query or status filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((complaint) => {
            const currentIdx = COMPLAINT_STATUSES.indexOf(complaint.status);
            return (
              <article
                key={complaint.id}
                className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5 cc-card-interactive hover:border-blue-300"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-blue-700">
                        {complaint.referenceCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{complaint.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {complaint.location}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                      {complaint.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                      {complaint.description}
                    </p>
                  </div>

                  <div className="shrink-0 flex flex-col sm:items-end gap-1.5">
                    <StatusIndicator status={complaint.status} />
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Submitted: {formatDateTime(complaint.createdAt)}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Updated: {formatDateTime(complaint.updatedAt)}
                    </p>
                  </div>
                </div>

                {/* 4-Step Status Progression */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {COMPLAINT_STATUSES.map((step, idx) => {
                    const isCompleted = idx < currentIdx;
                    const isCurrent = idx === currentIdx;
                    return (
                      <div key={step} className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0 ${
                              isCompleted
                                ? 'bg-emerald-600 text-white'
                                : isCurrent
                                  ? 'bg-[#0B1F3A] text-white'
                                  : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {isCompleted ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              idx + 1
                            )}
                          </span>
                          <div
                            className={`h-1 flex-1 rounded-full ${
                              idx <= currentIdx ? 'bg-blue-600' : 'bg-slate-200'
                            }`}
                          />
                        </div>
                        <p
                          className={`text-xs ${
                            idx <= currentIdx
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-400'
                          }`}
                        >
                          {step}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {complaint.imageData && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setPreviewImage(complaint.imageData!)}
                      className="inline-flex items-center gap-2.5 text-xs font-medium text-blue-700 hover:text-blue-900"
                    >
                      <img
                        src={complaint.imageData}
                        alt="Complaint attachment thumbnail"
                        className="w-12 h-12 rounded-md object-cover border border-slate-200"
                      />
                      <span>View Attached Evidence Photo</span>
                    </button>
                  </div>
                )}

                {/* Admin Response */}
                <div className="p-3.5 rounded-md bg-blue-50/50 border border-blue-200/70">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A]">
                    <MessageSquareText className="w-3.5 h-3.5 text-blue-700" />
                    <span>
                      Administrator Response
                      {complaint.respondedBy ? ` · ${complaint.respondedBy}` : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {complaint.adminResponse
                      ? complaint.adminResponse
                      : 'Awaiting initial review by the Campus Care administration desk.'}
                  </p>
                </div>

                {/* Activity Log */}
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2.5">
                    Activity Timeline
                  </p>
                  <ol className="space-y-2 border-l-2 border-slate-200 ml-2 pl-4">
                    {complaint.timeline.map((entry, idx) => (
                      <li
                        key={`${complaint.id}-${idx}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-900">
                            {entry.status}
                          </span>
                          <span className="text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-600">{entry.note}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums shrink-0">
                          {formatDateTime(entry.timestamp)} ({entry.actor})
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            );
          })}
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
