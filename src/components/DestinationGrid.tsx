import { ArrowRight } from 'lucide-react';
import type { Destination, Trip } from '../types/travel';
import { formatINR, groupTripsByThreeMonths } from '../utils/tripLogic';
import { DestinationArtwork } from './DestinationArtwork';

interface DestinationGridProps {
  heading: string;
  subheading: string;
  destinations: Destination[];
  trips: Trip[];
  onSelectDestination: (destinationId: string) => void;
}

export function DestinationGrid({
  heading,
  subheading,
  destinations,
  trips,
  onSelectDestination,
}: DestinationGridProps) {
  const ordered = [...destinations].sort((a, b) => a.featuredOrder - b.featuredOrder);

  return (
    <section aria-labelledby="seasonal-destinations-heading" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2
            id="seasonal-destinations-heading"
            className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]"
          >
            {heading}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            {subheading}
          </p>
        </div>
        <p className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
          {ordered.length} seasonal regions · 3-month departures
        </p>
      </div>

      {ordered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-base font-medium text-slate-900">No destinations published yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Log in through Client Studio to add seasonal destinations and upcoming trips.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ordered.map((destination) => {
            const schedule = groupTripsByThreeMonths(trips, destination.id);
            const tripCount = schedule.allTrips.length;

            return (
              <button
                key={destination.id}
                type="button"
                onClick={() => onSelectDestination(destination.id)}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-all duration-200 hover:border-slate-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
              >
                <DestinationArtwork
                  name={destination.name}
                  region={destination.region}
                  imageUrl={destination.imageUrl}
                  artworkTheme={destination.artworkTheme}
                  className="aspect-[4/3] w-full"
                />

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-[#0F5C5C] transition-colors">
                        {destination.name}
                      </h3>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#0F5C5C]"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      <span>{destination.region}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Best {destination.bestSeason}</span>
                    </p>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 line-clamp-2">
                      {destination.shortDescription}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs tabular-nums">
                    <span className="font-medium text-slate-700">
                      {tripCount} {tripCount === 1 ? 'trip' : 'trips'} (3 mo)
                    </span>
                    <span className="font-mono font-medium text-slate-900">
                      {schedule.lowestBudget !== null
                        ? `From ${formatINR(schedule.lowestBudget)}`
                        : 'Schedule soon'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
