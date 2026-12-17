import { useEffect, useState } from 'react';
import { LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createDestination,
  deleteDestination,
  fetchInquiries,
  updateCompanyProfile,
  updateDestination,
  updateInquiryStatus,
} from '../services/api';
import type {
  ArtworkTheme,
  CompanyProfile,
  Destination,
  Inquiry,
  SiteData,
} from '../types/travel';
import {
  validateCompanyPayload,
  validateDestinationPayload,
} from '../utils/tripLogic';
import { AdminTripEditor } from './AdminTripEditor';

interface AdminStudioProps {
  authToken: string;
  adminEmail: string | null;
  siteData: SiteData;
  onSiteUpdated: (site: SiteData) => void;
  onBackToSite: () => void;
  onLogout: () => void;
}

type StudioTab = 'company' | 'destinations' | 'trips' | 'inquiries';

const ARTWORK_THEMES: Array<{ value: ArtworkTheme; label: string }> = [
  { value: 'heritage', label: 'Sandstone Heritage' },
  { value: 'desert', label: 'Desert Horizon' },
  { value: 'coastal', label: 'Coastal Lagoon' },
  { value: 'mountain', label: 'Alpine Ridges' },
  { value: 'meghalaya', label: 'Emerald Highlands' },
  { value: 'himachal', label: 'Cedar Valleys' },
];

export function AdminStudio({
  authToken,
  adminEmail,
  siteData,
  onSiteUpdated,
  onBackToSite,
  onLogout,
}: AdminStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('company');

  // Company form state
  const [companyForm, setCompanyForm] = useState<CompanyProfile>(siteData.company);
  const [companySaving, setCompanySaving] = useState(false);
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [companyNotice, setCompanyNotice] = useState<string | null>(null);

  // Destination form state
  const [showDestForm, setShowDestForm] = useState(false);
  const [editingDestId, setEditingDestId] = useState<string | null>(null);
  const [confirmDeleteDestId, setConfirmDeleteDestId] = useState<string | null>(null);
  const [destForm, setDestForm] = useState({
    name: '',
    region: '',
    bestSeason: 'Dec – Feb',
    shortDescription: '',
    overview: '',
    imageUrl: '',
    artworkTheme: 'heritage' as ArtworkTheme,
    featuredOrder: String(siteData.destinations.length + 1),
  });
  const [destSaving, setDestSaving] = useState(false);
  const [destError, setDestError] = useState<string | null>(null);
  const [destNotice, setDestNotice] = useState<string | null>(null);

  // Inquiries state
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiriesError, setInquiriesError] = useState<string | null>(null);

  useEffect(() => {
    setCompanyForm(siteData.company);
  }, [siteData.company]);

  useEffect(() => {
    let cancelled = false;
    setInquiriesLoading(true);
    fetchInquiries(authToken)
      .then((res) => {
        if (!cancelled) {
          setInquiries(res.inquiries);
          setInquiriesError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setInquiriesError(err instanceof Error ? err.message : 'Unable to load inquiries.');
        }
      })
      .finally(() => {
        if (!cancelled) setInquiriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompanyError(null);
    setCompanyNotice(null);

    const validationError = validateCompanyPayload(companyForm);
    if (validationError) {
      setCompanyError(validationError);
      return;
    }

    setCompanySaving(true);
    try {
      const res = await updateCompanyProfile(authToken, companyForm);
      onSiteUpdated({ ...siteData, company: res.company });
      setCompanyNotice('Company details saved and updated live on your website.');
    } catch (err) {
      setCompanyError(err instanceof Error ? err.message : 'Unable to save company details.');
    } finally {
      setCompanySaving(false);
    }
  };

  const openCreateDestination = () => {
    setEditingDestId(null);
    setDestForm({
      name: '',
      region: '',
      bestSeason: 'Dec – Feb',
      shortDescription: '',
      overview: '',
      imageUrl: '',
      artworkTheme: 'heritage',
      featuredOrder: String(siteData.destinations.length + 1),
    });
    setDestError(null);
    setDestNotice(null);
    setShowDestForm(true);
  };

  const openEditDestination = (dest: Destination) => {
    setEditingDestId(dest.id);
    setDestForm({
      name: dest.name,
      region: dest.region,
      bestSeason: dest.bestSeason,
      shortDescription: dest.shortDescription,
      overview: dest.overview,
      imageUrl: dest.imageUrl,
      artworkTheme: dest.artworkTheme ?? 'heritage',
      featuredOrder: String(dest.featuredOrder),
    });
    setDestError(null);
    setDestNotice(null);
    setShowDestForm(true);
  };

  const handleSaveDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    setDestError(null);
    setDestNotice(null);

    const payload = {
      name: destForm.name.trim(),
      region: destForm.region.trim(),
      bestSeason: destForm.bestSeason.trim(),
      shortDescription: destForm.shortDescription.trim(),
      overview: destForm.overview.trim() || destForm.shortDescription.trim(),
      imageUrl: destForm.imageUrl.trim(),
      artworkTheme: destForm.artworkTheme,
      featuredOrder: Math.max(1, Number(destForm.featuredOrder) || 1),
    };

    const validationError = validateDestinationPayload(payload);
    if (validationError) {
      setDestError(validationError);
      return;
    }

    setDestSaving(true);
    try {
      const res = editingDestId
        ? await updateDestination(authToken, editingDestId, payload)
        : await createDestination(authToken, payload);
      onSiteUpdated(res.site);
      setShowDestForm(false);
      setEditingDestId(null);
      setDestNotice(editingDestId ? 'Destination updated live.' : 'New destination added to homepage grid.');
    } catch (err) {
      setDestError(err instanceof Error ? err.message : 'Unable to save destination.');
    } finally {
      setDestSaving(false);
    }
  };

  const handleDeleteDestination = async (id: string) => {
    setDestError(null);
    setDestNotice(null);
    try {
      const res = await deleteDestination(authToken, id);
      onSiteUpdated(res.site);
      setConfirmDeleteDestId(null);
      setDestNotice('Destination and its trips were removed.');
    } catch (err) {
      setDestError(err instanceof Error ? err.message : 'Unable to delete destination.');
    }
  };

  const handleStatusChange = async (id: string, status: Inquiry['status']) => {
    try {
      const res = await updateInquiryStatus(authToken, id, status);
      setInquiries(res.inquiries);
    } catch (err) {
      setInquiriesError(err instanceof Error ? err.message : 'Unable to update inquiry status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Client Studio Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Online Content Manager · Signed in as {adminEmail ?? 'Client Admin'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-950">
            Client Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToSite}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 whitespace-nowrap hover:bg-slate-50"
          >
            Preview Live Website
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Segmented Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Client Studio sections"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/75 p-1"
      >
        {(
          [
            { id: 'company', label: 'Company & Branding' },
            { id: 'destinations', label: `Destinations (${siteData.destinations.length})` },
            { id: 'trips', label: `3-Month Trips (${siteData.trips.length})` },
            { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
          ] as Array<{ id: StudioTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap tabular-nums transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Company & Branding */}
      {activeTab === 'company' && (
        <form
          onSubmit={handleSaveCompany}
          noValidate
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-950">
              Company Identity & Seasonal Copy
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Update your company name, homepage headings, and contact details. Changes publish immediately.
            </p>
          </div>

          {companyNotice && (
            <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-medium text-teal-900">
              {companyNotice}
            </div>
          )}
          {companyError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
            >
              {companyError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="comp-name" className="block text-xs font-medium text-slate-700 mb-1">
                Company Name
              </label>
              <input
                id="comp-name"
                type="text"
                required
                value={companyForm.companyName}
                onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="comp-season" className="block text-xs font-medium text-slate-700 mb-1">
                Seasonal Destinations Heading
              </label>
              <input
                id="comp-season"
                type="text"
                required
                value={companyForm.seasonHeading}
                onChange={(e) => setCompanyForm({ ...companyForm, seasonHeading: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="comp-tagline" className="block text-xs font-medium text-slate-700 mb-1">
                Homepage Tagline
              </label>
              <input
                id="comp-tagline"
                type="text"
                required
                value={companyForm.tagline}
                onChange={(e) => setCompanyForm({ ...companyForm, tagline: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="comp-sub" className="block text-xs font-medium text-slate-700 mb-1">
                Seasonal Section Description
              </label>
              <textarea
                id="comp-sub"
                rows={2}
                value={companyForm.seasonSubheading}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, seasonSubheading: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="comp-email" className="block text-xs font-medium text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                id="comp-email"
                type="email"
                required
                value={companyForm.contactEmail}
                onChange={(e) => setCompanyForm({ ...companyForm, contactEmail: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="comp-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                id="comp-phone"
                type="text"
                required
                value={companyForm.contactPhone}
                onChange={(e) => setCompanyForm({ ...companyForm, contactPhone: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="comp-location" className="block text-xs font-medium text-slate-700 mb-1">
                Office Location
              </label>
              <input
                id="comp-location"
                type="text"
                value={companyForm.officeLocation}
                onChange={(e) => setCompanyForm({ ...companyForm, officeLocation: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={companySaving}
              className="rounded-lg bg-[#0F5C5C] px-5 py-2 text-sm font-medium text-white hover:bg-[#0B4646] disabled:opacity-60"
            >
              {companySaving ? 'Saving...' : 'Save Company Details'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Destinations Manager */}
      {activeTab === 'destinations' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-950">
                Seasonal Destinations
              </h2>
              <p className="text-sm text-slate-600">
                Manage the destination cards featured on the homepage grid.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateDestination}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white whitespace-nowrap hover:bg-[#0B4646]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Destination</span>
            </button>
          </div>

          {destNotice && (
            <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-medium text-teal-900">
              {destNotice}
            </div>
          )}
          {destError && !showDestForm && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
            >
              {destError}
            </div>
          )}

          {showDestForm && (
            <form
              onSubmit={handleSaveDestination}
              noValidate
              className="rounded-xl border border-slate-300 bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-lg font-semibold text-slate-950">
                  {editingDestId ? 'Edit Destination' : 'Add New Seasonal Destination'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowDestForm(false)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Close form
                </button>
              </div>

              {destError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  {destError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="dest-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Destination Name
                  </label>
                  <input
                    id="dest-name"
                    type="text"
                    required
                    value={destForm.name}
                    onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
                    placeholder="e.g. Ladakh"
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="dest-region" className="block text-xs font-medium text-slate-700 mb-1">
                    Region
                  </label>
                  <input
                    id="dest-region"
                    type="text"
                    required
                    value={destForm.region}
                    onChange={(e) => setDestForm({ ...destForm, region: e.target.value })}
                    placeholder="e.g. Northern Himalayas"
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="dest-season" className="block text-xs font-medium text-slate-700 mb-1">
                    Best Season
                  </label>
                  <input
                    id="dest-season"
                    type="text"
                    required
                    value={destForm.bestSeason}
                    onChange={(e) => setDestForm({ ...destForm, bestSeason: e.target.value })}
                    placeholder="e.g. Dec – Feb"
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="dest-img" className="block text-xs font-medium text-slate-700 mb-1">
                    Photo URL (optional — leave blank for editorial artwork)
                  </label>
                  <input
                    id="dest-img"
                    type="text"
                    value={destForm.imageUrl}
                    onChange={(e) => setDestForm({ ...destForm, imageUrl: e.target.value })}
                    placeholder="https://... or /src/assets/images/..."
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="dest-theme" className="block text-xs font-medium text-slate-700 mb-1">
                    Fallback Artwork Style
                  </label>
                  <select
                    id="dest-theme"
                    value={destForm.artworkTheme}
                    onChange={(e) =>
                      setDestForm({ ...destForm, artworkTheme: e.target.value as ArtworkTheme })
                    }
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  >
                    {ARTWORK_THEMES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="dest-short" className="block text-xs font-medium text-slate-700 mb-1">
                    Card Summary (1 line)
                  </label>
                  <input
                    id="dest-short"
                    type="text"
                    required
                    value={destForm.shortDescription}
                    onChange={(e) =>
                      setDestForm({ ...destForm, shortDescription: e.target.value })
                    }
                    placeholder="High-altitude passes, monasteries, and starlit lakes."
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="dest-order" className="block text-xs font-medium text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    id="dest-order"
                    type="number"
                    min={1}
                    max={99}
                    value={destForm.featuredOrder}
                    onChange={(e) => setDestForm({ ...destForm, featuredOrder: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="dest-overview" className="block text-xs font-medium text-slate-700 mb-1">
                    Destination Detail Overview
                  </label>
                  <textarea
                    id="dest-overview"
                    rows={2}
                    value={destForm.overview}
                    onChange={(e) => setDestForm({ ...destForm, overview: e.target.value })}
                    placeholder="Longer seasonal description shown at the top of the 3-month schedule page."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDestForm(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={destSaving}
                  className="rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B4646] disabled:opacity-60"
                >
                  {destSaving ? 'Saving...' : editingDestId ? 'Save Changes' : 'Add Destination'}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {[...siteData.destinations]
              .sort((a, b) => a.featuredOrder - b.featuredOrder)
              .map((dest) => {
                const count = siteData.trips.filter((t) => t.destinationId === dest.id).length;
                return (
                  <div
                    key={dest.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono tabular-nums">#{dest.featuredOrder}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{dest.region}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Best {dest.bestSeason}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{count} trips</span>
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-950">{dest.name}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{dest.shortDescription}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDestination(dest)}
                        aria-label={`Edit destination ${dest.name}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteDestId === dest.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteDestination(dest.id)}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDestId(null)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDestId(dest.id)}
                          aria-label={`Delete destination ${dest.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: 3-Month Trips Manager */}
      {activeTab === 'trips' && (
        <AdminTripEditor
          authToken={authToken}
          destinations={siteData.destinations}
          trips={siteData.trips}
          onSiteUpdated={onSiteUpdated}
        />
      )}

      {/* TAB 4: Traveler Inquiries */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-950">
              Traveler Inquiries
            </h2>
            <p className="text-sm text-slate-600">
              Booking requests sent from your destination and search pages appear here in real time.
            </p>
          </div>

          {inquiriesError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
            >
              {inquiriesError}
            </div>
          )}

          {inquiriesLoading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading inquiries...
            </div>
          ) : inquiries.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No traveler inquiries received yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{inq.destinationName}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{inq.tripTitle}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{inq.travelersCount} travelers</span>
                    </p>
                    <p className="text-sm font-semibold text-slate-950">
                      {inq.travelerName} — {inq.phone} · {inq.email}
                    </p>
                    {inq.notes && <p className="text-xs text-slate-600">{inq.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label htmlFor={`status-${inq.id}`} className="sr-only">
                      Status for {inq.travelerName}
                    </label>
                    <select
                      id={`status-${inq.id}`}
                      value={inq.status}
                      onChange={(e) =>
                        handleStatusChange(inq.id, e.target.value as Inquiry['status'])
                      }
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:border-[#0F5C5C] focus:outline-none"
                    >
                      <option value="New">Status: New</option>
                      <option value="Contacted">Status: Contacted</option>
                      <option value="Confirmed">Status: Confirmed</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
