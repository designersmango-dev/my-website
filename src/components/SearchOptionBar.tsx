import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  TRIP_CATEGORIES,
  type BudgetRangeKey,
  type Destination,
  type DurationRangeKey,
  type SearchFilters,
  type TripCategory,
} from '../types/travel';
import { getThreeMonthWindow, hasActiveSearchFilters } from '../utils/tripLogic';

interface SearchOptionBarProps {
  destinations: Destination[];
  filters: SearchFilters;
  resultCount: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  onChangeFilters: (next: SearchFilters) => void;
  onResetFilters: () => void;
  onSubmitSearch: () => void;
}

const BUDGET_OPTIONS: Array<{ value: BudgetRangeKey; label: string }> = [
  { value: 'all', label: 'Any Budget' },
  { value: 'under-15k', label: 'Under ₹15,000' },
  { value: '15k-30k', label: '₹15,000 – ₹30,000' },
  { value: '30k-50k', label: '₹30,000 – ₹50,000' },
  { value: 'over-50k', label: 'Above ₹50,000' },
];

const DURATION_OPTIONS: Array<{ value: DurationRangeKey; label: string }> = [
  { value: 'all', label: 'Any Duration' },
  { value: 'short', label: 'Short (1–4 Days)' },
  { value: 'medium', label: 'Classic (5–7 Days)' },
  { value: 'extended', label: 'Extended (8+ Days)' },
];

export function SearchOptionBar({
  destinations,
  filters,
  resultCount,
  expanded,
  onToggleExpanded,
  onChangeFilters,
  onResetFilters,
  onSubmitSearch,
}: SearchOptionBarProps) {
  const upcomingMonths = getThreeMonthWindow();
  const isActive = hasActiveSearchFilters(filters);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitSearch();
  };

  return (
    <section
      id="search-option-section"
      aria-label="Trip search and filters"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs"
    >
      <form onSubmit={handleFormSubmit} className="space-y-4">
        {/* Primary Search Option row matching the wireframe */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-3">
            <label
              htmlFor="search-destination"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Destination
            </label>
            <div className="relative">
              <select
                id="search-destination"
                value={filters.destinationId}
                onChange={(e) =>
                  onChangeFilters({ ...filters, destinationId: e.target.value })
                }
                className="h-11 w-full appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              >
                <option value="all">All Destinations</option>
                {destinations.map((dest) => (
                  <option key={dest.id} value={dest.id}>
                    {dest.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="search-month"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Travel Month
            </label>
            <div className="relative">
              <select
                id="search-month"
                value={filters.monthKey}
                onChange={(e) =>
                  onChangeFilters({ ...filters, monthKey: e.target.value })
                }
                className="h-11 w-full appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              >
                <option value="all">Next 3 Months</option>
                {upcomingMonths.map((month) => (
                  <option key={month.key} value={month.key}>
                    {month.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="search-budget"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Budget
            </label>
            <div className="relative">
              <select
                id="search-budget"
                value={filters.budgetRange}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    budgetRange: e.target.value as BudgetRangeKey,
                  })
                }
                className="h-11 w-full appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              >
                {BUDGET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="search-category"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Category
            </label>
            <div className="relative">
              <select
                id="search-category"
                value={filters.category}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    category: e.target.value as 'all' | TripCategory,
                  })
                }
                className="h-11 w-full appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              >
                <option value="all">All Categories</option>
                {TRIP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F5C5C] px-4 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-[#0B4646] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Search</span>
            </button>
            <button
              type="button"
              onClick={onToggleExpanded}
              aria-expanded={expanded}
              aria-label="Toggle date and keyword filters"
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                expanded
                  ? 'border-[#0F5C5C] bg-teal-50/70 text-[#0F5C5C]'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Optional expanded filter row: Keyword, Exact Date, Duration */}
        {expanded && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="search-keyword"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Keyword or Place
              </label>
              <input
                id="search-keyword"
                type="text"
                value={filters.query}
                onChange={(e) =>
                  onChangeFilters({ ...filters, query: e.target.value })
                }
                placeholder="e.g. Udaipur, Kutch, Safari, Houseboat"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              />
            </div>

            <div>
              <label
                htmlFor="search-date"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Departing On or After
              </label>
              <input
                id="search-date"
                type="date"
                value={filters.exactDate}
                onChange={(e) =>
                  onChangeFilters({ ...filters, exactDate: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              />
            </div>

            <div>
              <label
                htmlFor="search-duration"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Trip Duration
              </label>
              <select
                id="search-duration"
                value={filters.durationRange}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    durationRange: e.target.value as DurationRangeKey,
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Quiet status / clear row when filters are active */}
        {isActive && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span className="tabular-nums">
              Showing <strong className="font-semibold text-slate-900">{resultCount}</strong> matching{' '}
              {resultCount === 1 ? 'trip' : 'trips'} across selected criteria
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#0F5C5C] hover:text-[#0B4646] hover:underline underline-offset-4"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
