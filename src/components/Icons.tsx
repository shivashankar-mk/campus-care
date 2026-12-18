import {
  AlertTriangle,
  Armchair,
  Building2,
  Bus,
  Droplets,
  Layers,
  Projector,
  Trash2,
  Trophy,
  Utensils,
  Wifi,
} from 'lucide-react';
import type { ComplaintStatus, ObservationIconKey } from '../types.ts';

export function CampusCareLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#0B1F3A" />
      <path
        d="M18 6.5L27.5 10.75V17.75C27.5 23.65 23.45 28.95 18 30.5C12.55 28.95 8.5 23.65 8.5 17.75V10.75L18 6.5Z"
        stroke="#60A5FA"
        strokeWidth="1.75"
        fill="#133360"
      />
      <path
        d="M14.2 18.2L16.9 20.9L22.3 15.1"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ObservationIcon({
  icon,
  className = 'w-5 h-5',
}: {
  icon: ObservationIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'droplets':
      return <Droplets className={className} />;
    case 'wallpaper':
      return <Layers className={className} />;
    case 'wifi':
      return <Wifi className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'projector':
      return <Projector className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'trash':
      return <Trash2 className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'alert':
      return <AlertTriangle className={className} />;
    case 'armchair':
      return <Armchair className={className} />;
    default:
      return <Building2 className={className} />;
  }
}

export function StatusIndicator({ status }: { status: ComplaintStatus | string }) {
  switch (status) {
    case 'Submitted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-slate-500 dark:bg-slate-400 shrink-0"
          />
          <span>Submitted</span>
        </span>
      );
    case 'Under Review':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] bg-[#FEF3C7] border border-amber-200 dark:bg-amber-950/90 dark:text-amber-200 dark:border-amber-800 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#B45309] dark:bg-amber-400 shrink-0"
          />
          <span>Under Review</span>
        </span>
      );
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] bg-[#DBEAFE] border border-blue-200 dark:bg-blue-950/90 dark:text-blue-200 dark:border-blue-800 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] dark:bg-blue-400 shrink-0"
          />
          <span>In Progress</span>
        </span>
      );
    case 'Resolved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] bg-[#DCFCE7] border border-emerald-200 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#15803D] dark:bg-emerald-400 shrink-0"
          />
          <span>Resolved</span>
        </span>
      );
    case 'Rejected':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] bg-[#FEE2E2] border border-red-200 dark:bg-red-950/90 dark:text-red-200 dark:border-red-800 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#B91C1C] dark:bg-red-400 shrink-0"
          />
          <span>Rejected</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-slate-500 dark:bg-slate-400 shrink-0"
          />
          <span>{status}</span>
        </span>
      );
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const diffSec = Math.round(diffMs / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.round(diffHr / 24);
    if (diffDays < 30) return `${diffDays}d ago`;
    const diffMonths = Math.round(diffDays / 30);
    if (diffMonths < 12) return `${diffMonths}mo ago`;
    return `${Math.round(diffDays / 365)}y ago`;
  } catch {
    return iso;
  }
}
