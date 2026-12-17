import { Calendar, MapPin } from 'lucide-react';
import type { Destination, SortOption, Trip } from '../types/travel';
import { formatINR, formatReadableDate } from '../utils/tripLogic';

interface SearchResultsViewProps {
  trips: Trip[];
  destinations: Destination[];
  sortBy: SortOption;
  onChangeSort: (sort: SortOption) => void;
  onSelectDestination: (destinationId: string) => void;
  onInquireTrip: (trip: Trip) => void;
  onResetFilters: () => void;
}

export function SearchResultsView({
  trips,
  destinations,
  sortBy,
  onChangeSort,
  onSelectDestination,
  onInquireTrip,
  onResetFilters,
}: SearchResultsViewProps) {
  const destMap = new Map(destinations.map((d) => [d.id, d]));

  return (
    <section aria-labelledby="search-results-heading" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="search-results-heading"
            className="font-display text-2xl font-semibold tracking-tight text-slate-950"
          >
            Matching Trips
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
            {trips.length} {trips.length === 1 ? 'trip' : 'trips'} match your destination, date, budget, and category filters.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-trips" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            Sort by
          </label>
          <select
            id="sort-trips"
            value={sortBy}
            onChange={(e) => onChangeSort(e.target.value as SortOption)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
          >
            <option value="date-asc">Soonest Departure</option>
            <option value="price-asc">Budget: Low to High</option>
            <option value="price-desc">Budget: High to Low</option>
            <option value="duration-asc">Duration: Shortest First</option>
          </select>
        </div>
      </div>

      {trips.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            No trips match this exact combination
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            Try widening your budget range, switching to All Categories, or browsing the next 3 months.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {trips.map((trip) => {
            const destination = destMap.get(trip.destinationId);
            return (
              <article
                key={trip.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <button
                      type="button"
                      onClick={() => onSelectDestination(trip.destinationId)}
                      className="font-semibold text-[#0F5C5C] hover:underline underline-offset-4"
                    >
                      {destination?.name ?? 'Destination'}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span>{trip.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {formatReadableDate(trip.departureDate)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{trip.durationDays} Days</span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-slate-950">
                    {trip.title}
                  </h3>

                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Starts in {trip.startingCity}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{trip.seatsAvailable} seats left</span>
                    {trip.highlights[0] && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{trip.highlights[0]}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">Budget</p>
                    <p className="font-mono text-lg font-semibold tabular-nums text-slate-950">
                      {formatINR(trip.budget)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectDestination(trip.destinationId)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 whitespace-nowrap hover:bg-slate-50"
                    >
                      3-Mo Schedule
                    </button>
                    <button
                      type="button"
                      onClick={() => onInquireTrip(trip)}
                      className="rounded-lg bg-[#0F5C5C] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-[#0B4646]"
                    >
                      Inquire
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
