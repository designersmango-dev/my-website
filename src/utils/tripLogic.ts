import {
  TRIP_CATEGORIES,
  type BudgetRangeKey,
  type CompanyProfile,
  type Destination,
  type DurationRangeKey,
  type MonthBucket,
  type SearchFilters,
  type Trip,
  type TripCategory,
} from '../types/travel';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  query: '',
  destinationId: 'all',
  monthKey: 'all',
  exactDate: '',
  budgetRange: 'all',
  durationRange: 'all',
  category: 'all',
  sortBy: 'date-asc',
};

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function formatReadableDate(dateStr: string): string {
  if (!isValidIsoDate(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d} ${SHORT_MONTH_NAMES[m - 1]} ${y}`;
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getThreeMonthWindow(referenceDate: Date = new Date()): Array<{
  key: string;
  label: string;
  shortLabel: string;
}> {
  const startYear = referenceDate.getUTCFullYear();
  const startMonth = referenceDate.getUTCMonth();
  const result: Array<{ key: string; label: string; shortLabel: string }> = [];

  for (let offset = 0; offset < 3; offset++) {
    const dt = new Date(Date.UTC(startYear, startMonth + offset, 1));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth();
    const key = `${y}-${String(m + 1).padStart(2, '0')}`;
    result.push({
      key,
      label: `${MONTH_NAMES[m]} ${y}`,
      shortLabel: `${SHORT_MONTH_NAMES[m]} ${y}`,
    });
  }
  return result;
}

/**
 * Groups trips for a specific destination into the upcoming 3-month schedule.
 * If trips exist outside the calendar window starting from referenceDate,
 * anchors the 3-month window on referenceDate first so the 3 upcoming months
 * are always clearly represented, and falls back to the earliest scheduled trip
 * month only when referenceDate produces zero matches and the destination has trips.
 */
export function groupTripsByThreeMonths(
  trips: Trip[],
  destinationId: string,
  referenceDate: Date = new Date()
): {
  months: MonthBucket[];
  allTrips: Trip[];
  lowestBudget: number | null;
  totalSeats: number;
} {
  const destTrips = trips
    .filter((t) => t.destinationId === destinationId)
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate));

  let windowMonths = getThreeMonthWindow(referenceDate);
  const windowKeys = new Set(windowMonths.map((w) => w.key));
  const hasAnyInReferenceWindow = destTrips.some((t) => windowKeys.has(getMonthKey(t.departureDate)));

  if (!hasAnyInReferenceWindow && destTrips.length > 0 && isValidIsoDate(destTrips[0].departureDate)) {
    const [y, m] = destTrips[0].departureDate.split('-').map(Number);
    windowMonths = getThreeMonthWindow(new Date(Date.UTC(y, m - 1, 1)));
  }

  const finalKeys = new Set(windowMonths.map((w) => w.key));
  const scopedTrips = destTrips.filter((t) => finalKeys.has(getMonthKey(t.departureDate)));

  const months: MonthBucket[] = windowMonths.map((m) => ({
    ...m,
    trips: scopedTrips.filter((t) => getMonthKey(t.departureDate) === m.key),
  }));

  const lowestBudget =
    scopedTrips.length > 0 ? Math.min(...scopedTrips.map((t) => t.budget)) : null;
  const totalSeats = scopedTrips.reduce((sum, t) => sum + Math.max(0, t.seatsAvailable), 0);

  return {
    months,
    allTrips: scopedTrips,
    lowestBudget,
    totalSeats,
  };
}

export function matchesBudgetRange(budget: number, range: BudgetRangeKey): boolean {
  switch (range) {
    case 'under-15k':
      return budget < 15000;
    case '15k-30k':
      return budget >= 15000 && budget <= 30000;
    case '30k-50k':
      return budget > 30000 && budget <= 50000;
    case 'over-50k':
      return budget > 50000;
    case 'all':
    default:
      return true;
  }
}

export function matchesDurationRange(durationDays: number, range: DurationRangeKey): boolean {
  switch (range) {
    case 'short':
      return durationDays <= 4;
    case 'medium':
      return durationDays >= 5 && durationDays <= 7;
    case 'extended':
      return durationDays >= 8;
    case 'all':
    default:
      return true;
  }
}

export function hasActiveSearchFilters(filters: SearchFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.destinationId !== 'all' ||
    filters.monthKey !== 'all' ||
    filters.exactDate.trim().length > 0 ||
    filters.budgetRange !== 'all' ||
    filters.durationRange !== 'all' ||
    filters.category !== 'all'
  );
}

export function filterTrips(
  trips: Trip[],
  destinations: Destination[],
  filters: SearchFilters
): Trip[] {
  const destMap = new Map(destinations.map((d) => [d.id, d]));
  const normalizedQuery = filters.query.trim().toLowerCase();

  const filtered = trips.filter((trip) => {
    if (filters.destinationId !== 'all' && trip.destinationId !== filters.destinationId) {
      return false;
    }

    if (filters.monthKey !== 'all' && getMonthKey(trip.departureDate) !== filters.monthKey) {
      return false;
    }

    if (filters.exactDate.trim() && isValidIsoDate(filters.exactDate.trim())) {
      if (trip.departureDate < filters.exactDate.trim()) {
        return false;
      }
    }

    if (!matchesBudgetRange(trip.budget, filters.budgetRange)) {
      return false;
    }

    if (!matchesDurationRange(trip.durationDays, filters.durationRange)) {
      return false;
    }

    if (filters.category !== 'all' && trip.category !== filters.category) {
      return false;
    }

    if (normalizedQuery) {
      const dest = destMap.get(trip.destinationId);
      const haystack = [
        trip.title,
        trip.category,
        trip.startingCity,
        dest?.name ?? '',
        dest?.region ?? '',
        ...trip.highlights,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.sortBy) {
      case 'price-asc':
        return a.budget - b.budget || a.departureDate.localeCompare(b.departureDate);
      case 'price-desc':
        return b.budget - a.budget || a.departureDate.localeCompare(b.departureDate);
      case 'duration-asc':
        return a.durationDays - b.durationDays || a.departureDate.localeCompare(b.departureDate);
      case 'date-asc':
      default:
        return a.departureDate.localeCompare(b.departureDate);
    }
  });
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateCompanyPayload(input: Partial<CompanyProfile>): string | null {
  if (!input.companyName || input.companyName.trim().length < 2 || input.companyName.trim().length > 80) {
    return 'Company name must be between 2 and 80 characters.';
  }
  if (!input.tagline || input.tagline.trim().length < 4 || input.tagline.trim().length > 160) {
    return 'Tagline must be between 4 and 160 characters.';
  }
  if (!input.seasonHeading || input.seasonHeading.trim().length < 3 || input.seasonHeading.trim().length > 100) {
    return 'Seasonal heading must be between 3 and 100 characters.';
  }
  if (!input.contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.contactEmail.trim())) {
    return 'Enter a valid contact email address.';
  }
  if (!input.contactPhone || input.contactPhone.trim().length < 7 || input.contactPhone.trim().length > 30) {
    return 'Enter a valid contact phone number.';
  }
  return null;
}

export function validateDestinationPayload(input: Partial<Destination>): string | null {
  if (!input.name || input.name.trim().length < 2 || input.name.trim().length > 60) {
    return 'Destination name must be between 2 and 60 characters.';
  }
  if (!input.region || input.region.trim().length < 2 || input.region.trim().length > 60) {
    return 'Region must be between 2 and 60 characters.';
  }
  if (!input.bestSeason || input.bestSeason.trim().length < 2 || input.bestSeason.trim().length > 50) {
    return 'Best season must be between 2 and 50 characters.';
  }
  if (!input.shortDescription || input.shortDescription.trim().length < 8 || input.shortDescription.trim().length > 180) {
    return 'Short description must be between 8 and 180 characters.';
  }
  if (input.imageUrl && !isSafeImageUrl(input.imageUrl)) {
    return 'Image URL must be an https://, http://, or local asset path.';
  }
  return null;
}

export function validateTripPayload(input: Partial<Trip>): string | null {
  if (!input.destinationId || input.destinationId.trim().length === 0) {
    return 'Please select a destination.';
  }
  if (!input.title || input.title.trim().length < 4 || input.title.trim().length > 100) {
    return 'Trip title must be between 4 and 100 characters.';
  }
  if (!input.departureDate || !isValidIsoDate(input.departureDate)) {
    return 'Enter a valid departure date (YYYY-MM-DD).';
  }
  if (
    typeof input.durationDays !== 'number' ||
    !Number.isInteger(input.durationDays) ||
    input.durationDays < 1 ||
    input.durationDays > 30
  ) {
    return 'Duration must be a whole number between 1 and 30 days.';
  }
  if (typeof input.budget !== 'number' || !Number.isFinite(input.budget) || input.budget < 1000 || input.budget > 1000000) {
    return 'Budget must be between ₹1,000 and ₹10,00,000.';
  }
  if (!input.category || !TRIP_CATEGORIES.includes(input.category as TripCategory)) {
    return 'Select a valid trip category.';
  }
  if (
    typeof input.seatsAvailable !== 'number' ||
    !Number.isInteger(input.seatsAvailable) ||
    input.seatsAvailable < 0 ||
    input.seatsAvailable > 200
  ) {
    return 'Available seats must be between 0 and 200.';
  }
  return null;
}

export function validateInquiryPayload(input: {
  tripId?: string;
  travelerName?: string;
  email?: string;
  phone?: string;
  travelersCount?: number;
  notes?: string;
}): string | null {
  if (!input.tripId || input.tripId.trim().length === 0) {
    return 'Trip reference is required.';
  }
  if (!input.travelerName || input.travelerName.trim().length < 2 || input.travelerName.trim().length > 80) {
    return 'Please enter your full name (2–80 characters).';
  }
  if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return 'Please enter a valid email address.';
  }
  if (!input.phone || input.phone.trim().length < 7 || input.phone.trim().length > 25) {
    return 'Please enter a valid phone number.';
  }
  if (
    typeof input.travelersCount !== 'number' ||
    !Number.isInteger(input.travelersCount) ||
    input.travelersCount < 1 ||
    input.travelersCount > 30
  ) {
    return 'Travelers count must be between 1 and 30.';
  }
  if (input.notes && input.notes.length > 500) {
    return 'Notes must be 500 characters or fewer.';
  }
  return null;
}
