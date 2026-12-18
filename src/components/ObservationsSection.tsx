import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Eye,
  LayoutGrid,
  List,
  MapPin,
  Search,
  SearchX,
  Wrench,
  X,
} from 'lucide-react';
import { OBSERVATION_CATEGORIES } from '../data/seedData.ts';
import type { CampusObservation, ObservationCategory } from '../types.ts';
import {
  formatDateTime,
  formatRelativeTime,
  ObservationIcon,
  StatusIndicator,
} from './Icons.tsx';
import { GlowCard } from './ui/GlowCard.tsx';
import { Modal } from './ui/Modal.tsx';
import { CardListSkeleton } from './ui/Skeleton.tsx';

interface ObservationsSectionProps {
  observations: CampusObservation[];
  onReportObservation: (observation: CampusObservation) => void;
  title?: string;
  subtitle?: string;
  initialSearchQuery?: string;
  embedded?: boolean;
  loading?: boolean;
}

export function ObservationsSection({
  observations,
  onReportObservation,
  title = 'Issue Directory',
  subtitle = 'Key infrastructure, connectivity, safety, and student amenity issues documented across the JAIN University FET campus.',
  initialSearchQuery = '',
  embedded = false,
  loading = false,
}: ObservationsSectionProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState<
    ObservationCategory | 'All'
  >('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Documented'>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [detailObs, setDetailObs] = useState<CampusObservation | null>(null);

  useEffect(() => {
    setSearchQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  const filteredObservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return observations.filter((obs) => {
      const matchesCategory =
        selectedCategory === 'All' || obs.category === selectedCategory;
      const matchesStatus = statusFilter === 'All' || statusFilter === 'Documented';
      const matchesQuery =
        q === '' ||
        obs.title.toLowerCase().includes(q) ||
        obs.description.toLowerCase().includes(q) ||
        obs.suggestedImprovement.toLowerCase().includes(q) ||
        obs.locationHint.toLowerCase().includes(q) ||
        obs.category.toLowerCase().includes(q);
      return matchesCategory && matchesStatus && matchesQuery;
    });
  }, [observations, searchQuery, selectedCategory, statusFilter]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setStatusFilter('All');
  };

  return (
    <section
      id="campus-observations"
      className={
        embedded
          ? 'space-y-5'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6'
      }
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1">
            Documented Findings ·{' '}
            <span className="font-mono tabular-nums">{observations.length}</span>{' '}
            Campus Issues
          </p>
          <h2 className="font-display text-xl sm:text-[28px] font-semibold tracking-tight text-[#0F172A] dark:text-white leading-tight">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <label htmlFor="observation-search" className="sr-only">
              Search campus issues
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="observation-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campus issues..."
              className="cc-input w-full h-9 pl-9 pr-8 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[8px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-[#2563EB]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter Dropdown */}
          <div>
            <label htmlFor="issue-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="issue-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'All' | 'Documented')
              }
              className="cc-input h-9 box-border py-0 px-3 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[8px] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-[#2563EB]"
            >
              <option value="All">All Statuses</option>
              <option value="Documented">Documented</option>
            </select>
          </div>

          {/* Cards / Table Segmented Control */}
          <div
            role="group"
            aria-label="View layout"
            className="hidden sm:inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[8px]"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Cards view"
              className={`h-8 px-2.5 rounded-[6px] flex items-center gap-1.5 text-xs font-medium transition-colors duration-150 ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`h-8 px-2.5 rounded-[6px] flex items-center gap-1.5 text-xs font-medium transition-colors duration-150 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div
        role="group"
        aria-label="Filter campus issues by category"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`cc-btn h-8 px-3 text-xs font-medium rounded-full border whitespace-nowrap ${
            selectedCategory === 'All'
              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] dark:bg-[#2563EB] dark:border-[#2563EB]'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300 hover:text-[#0B1F3A] dark:hover:text-white'
          }`}
        >
          All (<span className="tabular-nums">{observations.length}</span>)
        </button>
        {OBSERVATION_CATEGORIES.map((category) => {
          const count = observations.filter(
            (o) => o.category === category,
          ).length;
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`cc-btn h-8 px-3 text-xs font-medium rounded-full border whitespace-nowrap ${
                active
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300 hover:text-[#0B1F3A] dark:hover:text-white'
              }`}
            >
              {category} (<span className="tabular-nums">{count}</span>)
            </button>
          );
        })}
      </div>

      {/* Results */}
      {loading ? (
        <CardListSkeleton rows={3} />
      ) : filteredObservations.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[10px] p-10 text-center">
          <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto mb-3.5">
            <SearchX className="w-5 h-5" />
          </div>
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            No matching campus issues found
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Try clearing your search term or switching back to all categories to
            explore all documented campus issues.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="cc-btn mt-4 h-9 inline-flex items-center px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-[8px]"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[10px] overflow-hidden">
          <div className="overflow-x-auto max-h-[560px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-3 w-12">ID</th>
                  <th className="py-3 px-3">Issue</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Updated</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredObservations.map((obs) => (
                  <tr
                    key={obs.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors duration-150"
                  >
                    <td className="py-3 px-3 font-mono tabular-nums text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                      #{String(obs.number).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-[8px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#0B1F3A] dark:text-slate-200 flex items-center justify-center shrink-0">
                          <ObservationIcon icon={obs.icon} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 max-w-[220px]">
                          <p className="font-medium text-slate-900 dark:text-white truncate">
                            {obs.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {obs.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 max-w-[170px]">
                      <span className="block truncate" title={obs.locationHint}>
                        {obs.locationHint}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {obs.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusIndicator status="Documented" />
                    </td>
                    <td className="py-3 px-3 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(obs.updatedAt)}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailObs(obs)}
                          className="cc-btn h-7 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-[8px]"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => onReportObservation(obs)}
                          aria-label={`Report ${obs.title}`}
                          className="cc-btn group h-7 px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-[8px]"
                        >
                          <span>Report</span>
                          <ArrowRight className="w-3 h-3 cc-arrow" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredObservations.map((obs) => (
            <GlowCard
              key={obs.id}
              className="p-5 flex flex-col justify-between"
            >
              <div className="flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                      <span className="font-mono tabular-nums font-semibold text-[#2563EB] dark:text-blue-400">
                        #{String(obs.number).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {obs.category}
                      </span>
                    </div>
                    <div className="w-8 h-8 rounded-[8px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#0B1F3A] dark:text-slate-200 flex items-center justify-center shrink-0">
                      <ObservationIcon icon={obs.icon} className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {obs.title}
                    </h3>
                    <StatusIndicator status="Documented" />
                  </div>

                  <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {obs.description}
                  </p>

                  <div className="mt-3.5 p-3 rounded-[8px] bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-0.5">
                      Suggested Engineering Fix
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {obs.suggestedImprovement}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{obs.locationHint}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailObs(obs)}
                      aria-label={`View issue details for ${obs.title}`}
                      className="cc-btn h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-[8px]"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onReportObservation(obs)}
                      className="cc-btn cc-btn-primary group h-8 px-3 inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-[8px] whitespace-nowrap"
                    >
                      <span>Report</span>
                      <ArrowRight className="w-3.5 h-3.5 cc-arrow" />
                    </button>
                  </div>
                </div>
              </div>
            </GlowCard>
          ))}
        </div>
      )}

      {/* Issue Details Modal */}
      <Modal
        open={Boolean(detailObs)}
        onClose={() => setDetailObs(null)}
        title={
          detailObs
            ? `Issue Details #${String(detailObs.number).padStart(2, '0')} · ${detailObs.title}`
            : ''
        }
        subtitle={
          detailObs ? `${detailObs.category} · ${detailObs.locationHint}` : ''
        }
        maxWidthClass="max-w-lg"
      >
        {detailObs && (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#0B1F3A] dark:text-slate-200 flex items-center justify-center shrink-0">
                <ObservationIcon icon={detailObs.icon} className="w-5 h-5" />
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                <p className="font-medium text-slate-900 dark:text-white">
                  Location: {detailObs.locationHint}
                </p>
                <p className="font-mono tabular-nums">
                  Updated: {formatDateTime(detailObs.updatedAt)} (
                  {formatRelativeTime(detailObs.updatedAt)})
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Documented Issue Description
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {detailObs.description}
              </p>
            </div>

            <div className="p-3.5 rounded-[8px] bg-blue-50/60 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/80">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] dark:text-blue-200 mb-1">
                <Wrench className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
                <span>Suggested Improvement</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {detailObs.suggestedImprovement}
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDetailObs(null)}
                className="cc-btn h-9 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[8px]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailObs;
                  setDetailObs(null);
                  onReportObservation(target);
                }}
                className="cc-btn cc-btn-primary group h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#13294B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-[8px]"
              >
                <span>Report This Issue</span>
                <ArrowRight className="w-3.5 h-3.5 cc-arrow" />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
