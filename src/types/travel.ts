export type TripCategory =
  | 'Heritage & Culture'
  | 'Desert & Safari'
  | 'Backwaters & Wellness'
  | 'Coastal & Leisure'
  | 'Mountains & Trek'
  | 'Wildlife & Nature'
  | 'Spiritual & Retreat';

export const TRIP_CATEGORIES: readonly TripCategory[] = [
  'Heritage & Culture',
  'Desert & Safari',
  'Backwaters & Wellness',
  'Coastal & Leisure',
  'Mountains & Trek',
  'Wildlife & Nature',
  'Spiritual & Retreat',
] as const;

export type ArtworkTheme = 'meghalaya' | 'himachal' | 'desert' | 'coastal' | 'mountain' | 'heritage';

export interface CompanyProfile {
  companyName: string;
  tagline: string;
  seasonHeading: string;
  seasonSubheading: string;
  contactEmail: string;
  contactPhone: string;
  officeLocation: string;
}

export interface Destination {
  id: string;
  name: string;
  region: string;
  bestSeason: string;
  shortDescription: string;
  overview: string;
  imageUrl: string;
  artworkTheme?: ArtworkTheme;
  featuredOrder: number;
}

export interface Trip {
  id: string;
  destinationId: string;
  title: string;
  departureDate: string; // YYYY-MM-DD
  durationDays: number;
  budget: number; // INR per traveler
  category: TripCategory;
  seatsAvailable: number;
  startingCity: string;
  highlights: string[];
  itinerary: string[];
}

export interface Inquiry {
  id: string;
  tripId: string;
  tripTitle: string;
  destinationName: string;
  travelerName: string;
  email: string;
  phone: string;
  travelersCount: number;
  preferredDate: string;
  notes: string;
  status: 'New' | 'Contacted' | 'Confirmed';
  createdAt: string;
}

export interface SiteData {
  company: CompanyProfile;
  destinations: Destination[];
  trips: Trip[];
}

export type BudgetRangeKey = 'all' | 'under-15k' | '15k-30k' | '30k-50k' | 'over-50k';
export type DurationRangeKey = 'all' | 'short' | 'medium' | 'extended';
export type SortOption = 'date-asc' | 'price-asc' | 'price-desc' | 'duration-asc';

export interface SearchFilters {
  query: string;
  destinationId: string; // 'all' or specific destination id
  monthKey: string; // 'all' or 'YYYY-MM'
  exactDate: string; // '' or 'YYYY-MM-DD'
  budgetRange: BudgetRangeKey;
  durationRange: DurationRangeKey;
  category: 'all' | TripCategory;
  sortBy: SortOption;
}

export interface AuthStatus {
  isConfigured: boolean;
  isEnvManaged: boolean;
  isAuthenticated: boolean;
  adminEmail: string | null;
}

export interface MonthBucket {
  key: string; // YYYY-MM
  label: string; // e.g. "December 2026"
  shortLabel: string; // e.g. "Dec 2026"
  trips: Trip[];
}
