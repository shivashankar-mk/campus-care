import {
  AlertTriangle,
  Armchair,
  Building2,
  Bus,
  CheckCircle2,
  Clock,
  Droplets,
  Eye,
  Layers,
  Projector,
  Send,
  Trash2,
  Trophy,
  Utensils,
  Wifi,
  Wrench,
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

export function StatusIndicator({ status }: { status: ComplaintStatus }) {
  switch (status) {
    case 'Submitted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md whitespace-nowrap">
          <Send className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>Submitted</span>
        </span>
      );
    case 'Under Review':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md whitespace-nowrap">
          <Eye className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Under Review</span>
        </span>
      );
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-md whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span>In Progress</span>
        </span>
      );
    case 'Resolved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Resolved</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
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
