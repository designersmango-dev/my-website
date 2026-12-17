import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SEARCH_FILTERS,
  filterTrips,
  getThreeMonthWindow,
  groupTripsByThreeMonths,
  isSafeImageUrl,
  validateInquiryPayload,
  validateTripPayload,
} from './tripLogic';
import type { Destination, Trip } from '../types/travel';

const SAMPLE_DESTINATIONS: Destination[] = [
  {
    id: 'rajasthan',
    name: 'Rajasthan',
    region: 'Western India',
    bestSeason: 'Dec – Feb',
    shortDescription: 'Royal forts, desert camps, and sandstone lakes.',
    overview: 'Explore Jaipur, Udaipur, and Jaisalmer.',
    imageUrl: '/src/assets/images/test.jpg',
    featuredOrder: 1,
  },
  {
    id: 'gujarat',
    name: 'Gujarat',
    region: 'Western India',
    bestSeason: 'Nov – Feb',
    shortDescription: 'White Rann salt flats and Gir lions.',
    overview: 'Kutch cultural festival and heritage stepwells.',
    imageUrl: '/src/assets/images/test2.jpg',
    featuredOrder: 2,
  },
];

const SAMPLE_TRIPS: Trip[] = [
  {
    id: 't1',
    destinationId: 'rajasthan',
    title: 'Jaipur & Udaipur Heritage Trail',
    departureDate: '2026-12-22',
    durationDays: 5,
    budget: 22500,
    category: 'Heritage & Culture',
    seatsAvailable: 8,
    startingCity: 'Jaipur',
    highlights: ['Amber Fort', 'Lake Pichola'],
    itinerary: ['Day 1: Jaipur', 'Day 2: Udaipur'],
  },
  {
    id: 't2',
    destinationId: 'rajasthan',
    title: 'Jaisalmer Thar Desert Expedition',
    departureDate: '2027-01-14',
    durationDays: 4,
    budget: 14500,
    category: 'Desert & Safari',
    seatsAvailable: 12,
    startingCity: 'Jodhpur',
    highlights: ['Sam Sand Dunes', 'Sonar Quila'],
    itinerary: ['Day 1: Jodhpur', 'Day 2: Jaisalmer'],
  },
  {
    id: 't3',
    destinationId: 'rajasthan',
    title: 'Grand Royal Rajasthan Circuit',
    departureDate: '2027-02-10',
    durationDays: 8,
    budget: 42000,
    category: 'Heritage & Culture',
    seatsAvailable: 6,
    startingCity: 'Jaipur',
    highlights: ['Mehrangarh Fort', 'Udaipur Palaces'],
    itinerary: ['Day 1: Jaipur', 'Day 2: Pushkar'],
  },
  {
    id: 't4',
    destinationId: 'gujarat',
    title: 'White Rann of Kutch Full-Moon Camp',
    departureDate: '2027-01-20',
    durationDays: 4,
    budget: 18500,
    category: 'Desert & Safari',
    seatsAvailable: 10,
    startingCity: 'Bhuj',
    highlights: ['Dhordo Salt Flats', 'Mandvi Beach'],
    itinerary: ['Day 1: Bhuj', 'Day 2: White Rann'],
  },
];

test('getThreeMonthWindow handles year boundary rollover cleanly', () => {
  const window = getThreeMonthWindow(new Date('2026-12-17T00:00:00Z'));
  assert.deepEqual(
    window.map((w) => w.key),
    ['2026-12', '2027-01', '2027-02']
  );
  assert.equal(window[0].label, 'December 2026');
  assert.equal(window[1].label, 'January 2027');
  assert.equal(window[2].label, 'February 2027');
});

test('groupTripsByThreeMonths partitions destination trips into 3 monthly buckets', () => {
  const grouped = groupTripsByThreeMonths(
    SAMPLE_TRIPS,
    'rajasthan',
    new Date('2026-12-17T00:00:00Z')
  );
  assert.equal(grouped.months.length, 3);
  assert.equal(grouped.months[0].trips.length, 1);
  assert.equal(grouped.months[1].trips.length, 1);
  assert.equal(grouped.months[2].trips.length, 1);
  assert.equal(grouped.lowestBudget, 14500);
  assert.equal(grouped.totalSeats, 26);
});

test('filterTrips filters by destination, budget, category, and date accurately', () => {
  const rajasthanDesert = filterTrips(SAMPLE_TRIPS, SAMPLE_DESTINATIONS, {
    ...DEFAULT_SEARCH_FILTERS,
    destinationId: 'rajasthan',
    category: 'Desert & Safari',
    budgetRange: 'under-15k',
  });
  assert.equal(rajasthanDesert.length, 1);
  assert.equal(rajasthanDesert[0].id, 't2');

  const janTrips = filterTrips(SAMPLE_TRIPS, SAMPLE_DESTINATIONS, {
    ...DEFAULT_SEARCH_FILTERS,
    monthKey: '2027-01',
    sortBy: 'price-desc',
  });
  assert.deepEqual(
    janTrips.map((t) => t.id),
    ['t4', 't2']
  );

  const afterFeb = filterTrips(SAMPLE_TRIPS, SAMPLE_DESTINATIONS, {
    ...DEFAULT_SEARCH_FILTERS,
    exactDate: '2027-02-01',
  });
  assert.deepEqual(
    afterFeb.map((t) => t.id),
    ['t3']
  );
});

test('isSafeImageUrl blocks XSS protocols and traversal while allowing safe URLs', () => {
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageUrl('/src/assets/../secret.json'), false);
  assert.equal(isSafeImageUrl('/src/assets/images/dest_rajasthan.jpg'), true);
  assert.equal(isSafeImageUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafeImageUrl(''), true);
});

test('validateTripPayload and validateInquiryPayload reject invalid input', () => {
  assert.ok(validateTripPayload({ title: 'Hi', destinationId: 'rajasthan' }));
  assert.equal(
    validateTripPayload({
      destinationId: 'rajasthan',
      title: 'Pushkar Desert Weekend',
      departureDate: '2027-01-25',
      durationDays: 3,
      budget: 12000,
      category: 'Desert & Safari',
      seatsAvailable: 10,
    }),
    null
  );

  assert.ok(validateInquiryPayload({ tripId: 't1', travelerName: 'A', email: 'bad', phone: '123' }));
  assert.equal(
    validateInquiryPayload({
      tripId: 't1',
      travelerName: 'Arjun Menon',
      email: 'arjun@example.com',
      phone: '+91 9876543210',
      travelersCount: 2,
      notes: 'Window seat preferred',
    }),
    null
  );
});
