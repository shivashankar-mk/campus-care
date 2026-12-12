import { useEffect, useMemo, useState } from 'react';
import {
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
import { formatDateTime, StatusIndicator } from './Icons.tsx';
import type { PageView } from './Navbar.tsx';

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
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>('All');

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
  }, [user]);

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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
            Complaint Status Tracking
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            For student privacy, complaint histories and administrator
            responses are visible only to the student who submitted them. Sign
            in to the Student Portal to track your complaints.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('student')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-xl transition-colors"
            >
              Sign In via Student Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors"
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-blue-700 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
            Signed In as Campus Administrator
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            This page displays personal student complaint histories. Use the
            Administrator Dashboard to view, filter, and respond to all student
            complaints across campus.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-xl transition-colors"
          >
            Go to Administrator Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Student Complaint History · {user.name} ({user.usn})
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
            Complaint Tracking &amp; Timeline
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Inspect current status stages, submission timestamps, latest
            updates, and official administrator responses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('student')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-xl transition-colors self-start md:self-auto shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Complaint</span>
        </button>
      </div>

      {/* Filters */}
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

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Ref ID (e.g., CC-2026-001)..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Complaint Cards with Full Timeline */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          Loading complaint timeline...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#0B1F3A]">
            {complaints.length === 0
              ? 'No complaints found in your history'
              : 'No complaints match your search or filter'}
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            {complaints.length === 0
              ? 'Once you submit a complaint, every status update will appear here.'
              : 'Try resetting your search query or status filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((complaint) => (
            <article
              key={complaint.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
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
                  <h2 className="mt-1.5 font-display text-xl font-bold text-[#0B1F3A]">
                    {complaint.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {complaint.description}
                  </p>
                </div>

                <div className="shrink-0 flex flex-col sm:items-end gap-1.5">
                  <StatusIndicator status={complaint.status} />
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    Submitted: {formatDateTime(complaint.createdAt)}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    Updated: {formatDateTime(complaint.updatedAt)}
                  </p>
                </div>
              </div>

              {/* Admin Response Highlight */}
              <div className="mt-5 p-4 rounded-xl bg-blue-50/60 border border-blue-100">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A]">
                  <MessageSquareText className="w-4 h-4 text-blue-700" />
                  <span>Latest Administrator Response</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {complaint.adminResponse
                    ? complaint.adminResponse
                    : 'Awaiting initial review by the Campus Care administration desk.'}
                </p>
              </div>

              {/* Chronological Update Log */}
              <div className="mt-5">
                <p className="text-xs font-semibold text-slate-700 mb-3">
                  Activity Log
                </p>
                <ol className="space-y-3">
                  {complaint.timeline.map((entry, idx) => (
                    <li
                      key={`${complaint.id}-${idx}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-[#0B1F3A]">
                          {entry.status}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600">{entry.note}</span>
                      </div>
                      <div className="text-slate-500 font-mono tabular-nums shrink-0">
                        {formatDateTime(entry.timestamp)} ({entry.actor})
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
