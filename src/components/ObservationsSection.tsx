import { useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search, X } from 'lucide-react';
import { OBSERVATION_CATEGORIES } from '../data/seedData.ts';
import type { CampusObservation, ObservationCategory } from '../types.ts';
import { ObservationIcon } from './Icons.tsx';

interface ObservationsSectionProps {
  observations: CampusObservation[];
  onReportObservation: (observation: CampusObservation) => void;
  title?: string;
  subtitle?: string;
}

export function ObservationsSection({
  observations,
  onReportObservation,
  title = 'Campus Observations Directory',
  subtitle = 'Key infrastructure, connectivity, safety, and student amenity observations documented across the JAIN University FET campus.',
}: ObservationsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    ObservationCategory | 'All'
  >('All');

  const filteredObservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return observations.filter((obs) => {
      const matchesCategory =
        selectedCategory === 'All' || obs.category === selectedCategory;
      const matchesQuery =
        q === '' ||
        obs.title.toLowerCase().includes(q) ||
        obs.description.toLowerCase().includes(q) ||
        obs.suggestedImprovement.toLowerCase().includes(q) ||
        obs.locationHint.toLowerCase().includes(q) ||
        obs.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [observations, searchQuery, selectedCategory]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  return (
    <section
      id="campus-observations"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-blue-700 tracking-wide mb-2">
            Observed Campus Issues ·{' '}
            <span className="font-mono tabular-nums">{observations.length}</span>{' '}
            Documented Items
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
            {title}
          </h2>
          <p className="mt-2 text-slate-600 text-base leading-relaxed">
            {subtitle}
          </p>
        </div>

        {/* Search Input */}
        <div className="w-full lg:w-80 shrink-0">
          <label htmlFor="observation-search" className="sr-only">
            Search campus observations
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="observation-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search observations or locations..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-shadow"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div
        role="group"
        aria-label="Filter observations by category"
        className="flex flex-wrap items-center gap-2 py-6"
      >
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            selectedCategory === 'All'
              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
              : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-[#0B1F3A]'
          }`}
        >
          All Categories ({observations.length})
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
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-[#0B1F3A]'
              }`}
            >
              {category} ({count})
            </button>
          );
        })}
      </div>

      {/* Observations Grid */}
      {filteredObservations.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#0B1F3A]">
            No matching observations found
          </p>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            Try clearing your search term or switching back to all categories to
            browse all campus observations.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#14325C] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredObservations.map((obs) => (
            <article
              key={obs.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div>
                {/* Top row: Unboxed metadata + Icon */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="text-xs font-medium text-slate-500 flex items-center gap-2 flex-wrap">
                    <span className="font-mono tabular-nums font-semibold text-blue-700">
                      #{String(obs.number).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{obs.category}</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <ObservationIcon icon={obs.icon} className="w-5 h-5" />
                  </div>
                </div>

                {/* Title & Description */}
                <h3 className="font-display text-lg font-bold text-[#0B1F3A] leading-snug">
                  {obs.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {obs.description}
                </p>

                {/* Suggested Improvement */}
                <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs font-semibold text-[#0B1F3A] mb-1">
                    Suggested Improvement
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {obs.suggestedImprovement}
                  </p>
                </div>
              </div>

              {/* Footer: Location + Action */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{obs.locationHint}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onReportObservation(obs)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <span>Report an Issue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
