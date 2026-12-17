import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { createTrip, deleteTrip, updateTrip } from '../services/api';
import {
  TRIP_CATEGORIES,
  type Destination,
  type SiteData,
  type Trip,
  type TripCategory,
} from '../types/travel';
import { formatINR, formatReadableDate, validateTripPayload } from '../utils/tripLogic';

interface AdminTripEditorProps {
  authToken: string;
  destinations: Destination[];
  trips: Trip[];
  onSiteUpdated: (site: SiteData) => void;
}

interface TripFormState {
  destinationId: string;
  title: string;
  departureDate: string;
  durationDays: string;
  budget: string;
  category: TripCategory;
  seatsAvailable: string;
  startingCity: string;
  highlightsText: string;
  itineraryText: string;
}

function emptyTripForm(defaultDestinationId: string): TripFormState {
  return {
    destinationId: defaultDestinationId,
    title: '',
    departureDate: '2027-01-20',
    durationDays: '5',
    budget: '22000',
    category: 'Heritage & Culture',
    seatsAvailable: '10',
    startingCity: '',
    highlightsText: '',
    itineraryText: '',
  };
}

export function AdminTripEditor({
  authToken,
  destinations,
  trips,
  onSiteUpdated,
}: AdminTripEditorProps) {
  const [filterDestId, setFilterDestId] = useState<string>('all');
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<TripFormState>(() =>
    emptyTripForm(destinations[0]?.id ?? '')
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const destMap = new Map(destinations.map((d) => [d.id, d]));
  const visibleTrips =
    filterDestId === 'all'
      ? trips
      : trips.filter((t) => t.destinationId === filterDestId);

  const openCreateForm = () => {
    setEditingTripId(null);
    setForm(
      emptyTripForm(
        filterDestId !== 'all' ? filterDestId : destinations[0]?.id ?? ''
      )
    );
    setError(null);
    setNotice(null);
    setShowForm(true);
  };

  const openEditForm = (trip: Trip) => {
    setEditingTripId(trip.id);
    setForm({
      destinationId: trip.destinationId,
      title: trip.title,
      departureDate: trip.departureDate,
      durationDays: String(trip.durationDays),
      budget: String(trip.budget),
      category: trip.category,
      seatsAvailable: String(trip.seatsAvailable),
      startingCity: trip.startingCity,
      highlightsText: trip.highlights.join('\n'),
      itineraryText: trip.itinerary.join('\n'),
    });
    setError(null);
    setNotice(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const payload = {
      destinationId: form.destinationId,
      title: form.title.trim(),
      departureDate: form.departureDate.trim(),
      durationDays: Number(form.durationDays),
      budget: Number(form.budget),
      category: form.category,
      seatsAvailable: Number(form.seatsAvailable),
      startingCity: form.startingCity.trim() || 'Major Hub',
      highlights: form.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      itinerary: form.itineraryText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const validationError = validateTripPayload(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      const response = editingTripId
        ? await updateTrip(authToken, editingTripId, payload)
        : await createTrip(authToken, payload);
      onSiteUpdated(response.site);
      setShowForm(false);
      setEditingTripId(null);
      setNotice(editingTripId ? 'Trip updated and published live.' : 'New trip added to the 3-month schedule.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save trip.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setNotice(null);
    try {
      const response = await deleteTrip(authToken, id);
      onSiteUpdated(response.site);
      setConfirmDeleteId(null);
      setNotice('Trip removed from schedule.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete trip.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label htmlFor="admin-trip-dest-filter" className="text-xs font-medium text-slate-600">
            Destination
          </label>
          <select
            id="admin-trip-dest-filter"
            value={filterDestId}
            onChange={(e) => setFilterDestId(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
          >
            <option value="all">All Destinations ({trips.length})</option>
            {destinations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({trips.filter((t) => t.destinationId === d.id).length})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          disabled={destinations.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white whitespace-nowrap hover:bg-[#0B4646] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Trip</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-medium text-teal-900">
          {notice}
        </div>
      )}
      {error && !showForm && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          noValidate
          className="rounded-xl border border-slate-300 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-lg font-semibold text-slate-950">
              {editingTripId ? 'Edit Scheduled Trip' : 'Add New Trip to 3-Month Schedule'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Close form
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="trip-dest" className="block text-xs font-medium text-slate-700 mb-1">
                Destination
              </label>
              <select
                id="trip-dest"
                value={form.destinationId}
                onChange={(e) => setForm({ ...form, destinationId: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="trip-title" className="block text-xs font-medium text-slate-700 mb-1">
                Trip Title
              </label>
              <input
                id="trip-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Udaipur Lakes & Kumbhalgarh Winter Tour"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="trip-date" className="block text-xs font-medium text-slate-700 mb-1">
                Departure Date
              </label>
              <input
                id="trip-date"
                type="date"
                required
                value={form.departureDate}
                onChange={(e) => setForm({ ...form, departureDate: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="trip-days" className="block text-xs font-medium text-slate-700 mb-1">
                Duration (Days)
              </label>
              <input
                id="trip-days"
                type="number"
                min={1}
                max={30}
                required
                value={form.durationDays}
                onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="trip-budget" className="block text-xs font-medium text-slate-700 mb-1">
                Budget per Traveler (INR)
              </label>
              <input
                id="trip-budget"
                type="number"
                min={1000}
                max={1000000}
                step={100}
                required
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="trip-category" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="trip-category"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as TripCategory })
                }
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              >
                {TRIP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="trip-seats" className="block text-xs font-medium text-slate-700 mb-1">
                Available Seats
              </label>
              <input
                id="trip-seats"
                type="number"
                min={0}
                max={200}
                required
                value={form.seatsAvailable}
                onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="trip-city" className="block text-xs font-medium text-slate-700 mb-1">
                Starting City
              </label>
              <input
                id="trip-city"
                type="text"
                value={form.startingCity}
                onChange={(e) => setForm({ ...form, startingCity: e.target.value })}
                placeholder="e.g. Jaipur"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="trip-highlights" className="block text-xs font-medium text-slate-700 mb-1">
                Key Highlights (one per line)
              </label>
              <textarea
                id="trip-highlights"
                rows={3}
                value={form.highlightsText}
                onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                placeholder={'Amber Fort sunrise\nPrivate desert camp\nLocal culinary walk'}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="trip-itinerary" className="block text-xs font-medium text-slate-700 mb-1">
                Day-by-Day Itinerary (one day per line)
              </label>
              <textarea
                id="trip-itinerary"
                rows={3}
                value={form.itineraryText}
                onChange={(e) => setForm({ ...form, itineraryText: e.target.value })}
                placeholder={'Day 1: Arrival & heritage walk\nDay 2: Fort & palace tour'}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B4646] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingTripId ? 'Save Changes' : 'Publish Trip'}
            </button>
          </div>
        </form>
      )}

      {/* Trips list */}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {visibleTrips.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No trips scheduled for this selection yet. Click Add Trip to publish one.
          </div>
        ) : (
          visibleTrips.map((trip) => {
            const dest = destMap.get(trip.destinationId);
            return (
              <div
                key={trip.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">{dest?.name ?? 'Unknown'}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{formatReadableDate(trip.departureDate)}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{trip.durationDays} Days</span>
                    <span aria-hidden="true"> · </span>
                    <span>{trip.category}</span>
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-950">{trip.title}</p>
                  <p className="mt-0.5 text-xs font-mono tabular-nums text-slate-600">
                    {formatINR(trip.budget)} · {trip.seatsAvailable} seats open · Starts {trip.startingCity}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditForm(trip)}
                    aria-label={`Edit trip ${trip.title}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteId === trip.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(trip.id)}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(trip.id)}
                      aria-label={`Delete trip ${trip.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
