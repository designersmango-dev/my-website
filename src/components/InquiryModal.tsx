import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { submitTravelerInquiry } from '../services/api';
import type { Destination, Trip } from '../types/travel';
import { formatINR, formatReadableDate, validateInquiryPayload } from '../utils/tripLogic';

interface InquiryModalProps {
  trip: Trip;
  destination: Destination | undefined;
  onClose: () => void;
}

export function InquiryModal({ trip, destination, onClose }: InquiryModalProps) {
  const [travelerName, setTravelerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [travelersCount, setTravelersCount] = useState('2');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      tripId: trip.id,
      travelerName: travelerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      travelersCount: Number(travelersCount),
      notes: notes.trim(),
    };

    const validationError = validateInquiryPayload(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitTravelerInquiry(payload);
      setSubmittedMessage(response.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {destination?.name ?? 'Trip Inquiry'} · {formatReadableDate(trip.departureDate)} ·{' '}
              <span className="font-mono tabular-nums">{formatINR(trip.budget)}</span>
            </p>
            <h2
              id="inquiry-modal-title"
              className="mt-1 font-display text-xl font-semibold text-slate-950"
            >
              {trip.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiry dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {submittedMessage ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F5C5C]" aria-hidden="true" />
              <div>
                <p className="font-semibold">Inquiry received</p>
                <p className="mt-1 text-teal-900">{submittedMessage}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B4646]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="inq-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="inq-name"
                type="text"
                required
                value={travelerName}
                onChange={(e) => setTravelerName(e.target.value)}
                placeholder="e.g. Arjun Menon"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="inq-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="inq-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
                />
              </div>
              <div>
                <label htmlFor="inq-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Phone / WhatsApp
                </label>
                <input
                  id="inq-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="inq-count" className="block text-xs font-medium text-slate-700 mb-1">
                Number of Travelers
              </label>
              <input
                id="inq-count"
                type="number"
                min={1}
                max={30}
                required
                value={travelersCount}
                onChange={(e) => setTravelersCount(e.target.value)}
                className="h-10 w-32 rounded-lg border border-slate-300 px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              />
            </div>

            <div>
              <label htmlFor="inq-notes" className="block text-xs font-medium text-slate-700 mb-1">
                Special Requests (Optional)
              </label>
              <textarea
                id="inq-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Room preferences, pickup city, or custom date requests..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B4646] disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
