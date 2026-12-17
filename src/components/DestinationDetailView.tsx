import { useState } from 'react';
import { ArrowLeft, Calendar, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import type { Destination, Trip } from '../types/travel';
import {
  formatINR,
  formatReadableDate,
  groupTripsByThreeMonths,
} from '../utils/tripLogic';
import { DestinationArtwork } from './DestinationArtwork';

interface DestinationDetailViewProps {
  destination: Destination;
  trips: Trip[];
  onBack: () => void;
  onInquireTrip: (trip: Trip) => void;
}

export function DestinationDetailView({
  destination,
  trips,
  onBack,
  onInquireTrip,
}: DestinationDetailViewProps) {
  const schedule = groupTripsByThreeMonths(trips, destination.id);
  const [activeMonthKey, setActiveMonthKey] = useState<string>('all');
  const [expandedTripIds, setExpandedTripIds] = useState<Record<string, boolean>>({});

  const visibleBuckets =
    activeMonthKey === 'all'
      ? schedule.months
      : schedule.months.filter((m) => m.key === activeMonthKey);

  const toggleItinerary = (tripId: string) => {
    setExpandedTripIds((prev) => ({ ...prev, [tripId]: !prev[tripId] }));
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumb / Back action */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All Seasonal Destinations</span>
        </button>
      </div>

      {/* 2-Column balanced destination overview */}
      <section className="grid grid-cols-1 gap-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-7 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-5">
          <DestinationArtwork
            name={destination.name}
            region={destination.region}
            imageUrl={destination.imageUrl}
            artworkTheme={destination.artworkTheme}
            className="aspect-[4/3] w-full rounded-lg lg:h-full lg:aspect-auto"
          />
        </div>

        <div className="flex flex-col justify-between gap-6 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-slate-500">
              <span>{destination.region}</span>
              <span aria-hidden="true"> · </span>
              <span>Peak Season: {destination.bestSeason}</span>
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl [text-wrap:balance]">
              {destination.name} — 3-Month Trip Schedule
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 max-w-2xl">
              {destination.overview || destination.shortDescription}
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-5">
            <div>
              <dt className="text-xs text-slate-500">Scheduled Trips</dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-950">
                {schedule.allTrips.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Starting Budget</dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-950">
                {schedule.lowestBudget !== null ? formatINR(schedule.lowestBudget) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Open Seats</dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-950">
                {schedule.totalSeats}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 3-Month Calendar Filter Tabs */}
      <section aria-labelledby="three-month-heading" className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="three-month-heading"
              className="font-display text-2xl font-semibold tracking-tight text-slate-950"
            >
              Upcoming 3-Month Departures
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a month below to view confirmed departure dates, trip durations, and budgets for {destination.name}.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter 3-month schedule by month"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeMonthKey === 'all'}
              onClick={() => setActiveMonthKey('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeMonthKey === 'all'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              All 3 Months ({schedule.allTrips.length})
            </button>
            {schedule.months.map((bucket) => (
              <button
                key={bucket.key}
                type="button"
                role="tab"
                aria-selected={activeMonthKey === bucket.key}
                onClick={() => setActiveMonthKey(bucket.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap tabular-nums transition-colors ${
                  activeMonthKey === bucket.key
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {bucket.shortLabel} ({bucket.trips.length})
              </button>
            ))}
          </div>
        </div>

        {/* Monthly departure sections */}
        <div className="space-y-8">
          {visibleBuckets.map((bucket) => (
            <div key={bucket.key} className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-2.5">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  {bucket.label}
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {bucket.trips.length} {bucket.trips.length === 1 ? 'departure' : 'departures'}
                </span>
              </div>

              {bucket.trips.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-500">
                  No departures scheduled in {bucket.label} for {destination.name} yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {bucket.trips.map((trip) => {
                    const isOpen = Boolean(expandedTripIds[trip.id]);
                    return (
                      <article
                        key={trip.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-medium text-slate-700">
                              <Calendar className="h-3.5 w-3.5 text-[#0F5C5C]" aria-hidden="true" />
                              {formatReadableDate(trip.departureDate)}
                            </span>
                            <span>
                              {trip.category}
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">
                                {trip.durationDays} Days / {Math.max(1, trip.durationDays - 1)} Nights
                              </span>
                            </span>
                          </div>

                          <h4 className="mt-2 font-display text-lg font-semibold text-slate-950">
                            {trip.title}
                          </h4>

                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-600">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>
                              Starts in {trip.startingCity}
                              <span aria-hidden="true"> · </span>
                              <span className="tabular-nums">
                                {trip.seatsAvailable > 0
                                  ? `${trip.seatsAvailable} seats available`
                                  : 'Waitlist only'}
                              </span>
                            </span>
                          </p>

                          {trip.highlights.length > 0 && (
                            <ul className="mt-3.5 space-y-1 text-sm text-slate-600">
                              {trip.highlights.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {trip.itinerary.length > 0 && (
                            <div className="mt-4">
                              <button
                                type="button"
                                onClick={() => toggleItinerary(trip.id)}
                                aria-expanded={isOpen}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F5C5C] hover:text-[#0B4646] hover:underline underline-offset-4"
                              >
                                {isOpen ? (
                                  <>
                                    <span>Hide day-by-day itinerary</span>
                                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  </>
                                ) : (
                                  <>
                                    <span>View day-by-day itinerary ({trip.itinerary.length} steps)</span>
                                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  </>
                                )}
                              </button>

                              {isOpen && (
                                <ol className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                                  {trip.itinerary.map((step, idx) => (
                                    <li key={idx}>{step}</li>
                                  ))}
                                </ol>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                          <div>
                            <p className="text-xs text-slate-500">Per traveler</p>
                            <p className="font-mono text-lg font-semibold tabular-nums text-slate-950">
                              {formatINR(trip.budget)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onInquireTrip(trip)}
                            className="rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-[#0B4646] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
                          >
                            Inquire / Book
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
