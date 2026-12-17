import { useEffect, useMemo, useState } from 'react';
import { AdminStudio } from './components/AdminStudio';
import { AuthModal } from './components/AuthModal';
import { DestinationDetailView } from './components/DestinationDetailView';
import { DestinationGrid } from './components/DestinationGrid';
import { InquiryModal } from './components/InquiryModal';
import { SearchOptionBar } from './components/SearchOptionBar';
import { SearchResultsView } from './components/SearchResultsView';
import { TopBar } from './components/TopBar';
import { INITIAL_SITE_DATA } from './data/seedData';
import { fetchAuthStatus, fetchSiteData, logoutAdmin } from './services/api';
import type { AuthStatus, SearchFilters, SiteData, Trip } from './types/travel';
import {
  DEFAULT_SEARCH_FILTERS,
  filterTrips,
  hasActiveSearchFilters,
} from './utils/tripLogic';

type ActiveView = 'home' | 'destination' | 'admin';

export default function App() {
  const [siteData, setSiteData] = useState<SiteData>(INITIAL_SITE_DATA);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(null);

  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_SEARCH_FILTERS);
  const [searchExpanded, setSearchExpanded] = useState(false);

  const [inquiryTrip, setInquiryTrip] = useState<Trip | null>(null);

  // Auth token kept strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    isConfigured: false,
    isEnvManaged: false,
    isAuthenticated: false,
    adminEmail: null,
  });
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchSiteData(), fetchAuthStatus(null)])
      .then(([site, auth]) => {
        if (cancelled) return;
        setSiteData(site);
        setAuthStatus(auth);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to reach travel server.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync browser tab title when client updates company name online
  useEffect(() => {
    document.title = `${siteData.company.companyName} — Seasonal Destinations & 3-Month Trip Schedules`;
  }, [siteData.company.companyName]);

  const filteredTrips = useMemo(
    () => filterTrips(siteData.trips, siteData.destinations, filters),
    [siteData.trips, siteData.destinations, filters]
  );

  const isSearchActive = hasActiveSearchFilters(filters);

  const selectedDestination = useMemo(
    () => siteData.destinations.find((d) => d.id === selectedDestinationId) ?? null,
    [siteData.destinations, selectedDestinationId]
  );

  const handleSelectDestination = (destinationId: string) => {
    setSelectedDestinationId(destinationId);
    setActiveView('destination');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateHome = () => {
    setActiveView('home');
    setSelectedDestinationId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFocusSearch = () => {
    setActiveView('home');
    setSelectedDestinationId(null);
    setSearchExpanded(true);
    setTimeout(() => {
      document.getElementById('search-destination')?.focus();
      document
        .getElementById('search-option-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleOpenSchedulePreview = () => {
    const first = [...siteData.destinations].sort((a, b) => a.featuredOrder - b.featuredOrder)[0];
    if (first) {
      handleSelectDestination(first.id);
    }
  };

  const handleScrollContact = () => {
    if (activeView === 'admin') {
      setActiveView('home');
    }
    setTimeout(() => {
      document.getElementById('site-footer')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handlePrimaryTopBarAction = async () => {
    if (authStatus.isAuthenticated && authToken) {
      setActiveView(activeView === 'admin' ? 'home' : 'admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    try {
      const freshStatus = await fetchAuthStatus(authToken);
      setAuthStatus(freshStatus);
    } catch {
      // Keep current status and open modal
    }
    setShowAuthModal(true);
  };

  const handleAuthenticated = (token: string, nextStatus: AuthStatus) => {
    setAuthToken(token);
    setAuthStatus(nextStatus);
    setShowAuthModal(false);
    setActiveView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin(authToken);
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setAuthStatus((prev) => ({
      ...prev,
      isAuthenticated: false,
      adminEmail: null,
    }));
    setActiveView('home');
  };

  const handleSubmitSearch = () => {
    if (!hasActiveSearchFilters(filters)) {
      setSearchExpanded(true);
    }
    setActiveView('home');
    setTimeout(() => {
      document
        .getElementById('search-results-heading')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const inquiryDestination = inquiryTrip
    ? siteData.destinations.find((d) => d.id === inquiryTrip.destinationId)
    : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] text-slate-900">
      <TopBar
        companyName={siteData.company.companyName}
        isAuthenticated={authStatus.isAuthenticated && Boolean(authToken)}
        activeView={activeView}
        onNavigateHome={handleNavigateHome}
        onFocusSearch={handleFocusSearch}
        onOpenSchedulePreview={handleOpenSchedulePreview}
        onScrollContact={handleScrollContact}
        onPrimaryAction={handlePrimaryTopBarAction}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {loadError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="space-y-6 py-8" aria-busy="true">
            <div className="h-10 w-72 rounded-lg bg-slate-200/80 animate-pulse" />
            <div className="h-24 w-full rounded-xl bg-slate-200/70 animate-pulse" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-72 rounded-xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          </div>
        ) : activeView === 'admin' && authToken && authStatus.isAuthenticated ? (
          <AdminStudio
            authToken={authToken}
            adminEmail={authStatus.adminEmail}
            siteData={siteData}
            onSiteUpdated={setSiteData}
            onBackToSite={handleNavigateHome}
            onLogout={handleLogout}
          />
        ) : activeView === 'destination' && selectedDestination ? (
          <DestinationDetailView
            destination={selectedDestination}
            trips={siteData.trips}
            onBack={handleNavigateHome}
            onInquireTrip={setInquiryTrip}
          />
        ) : (
          <div className="space-y-10">
            {/* Editorial Header + Prominent Search Option Bar (mirrors the wireframe sketch) */}
            <section className="space-y-6">
              <div className="max-w-3xl">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl leading-[1.12] [text-wrap:balance]">
                  {siteData.company.companyName}
                </h1>
                <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
                  {siteData.company.tagline}
                </p>
              </div>

              <SearchOptionBar
                destinations={siteData.destinations}
                filters={filters}
                resultCount={filteredTrips.length}
                expanded={searchExpanded}
                onToggleExpanded={() => setSearchExpanded((v) => !v)}
                onChangeFilters={setFilters}
                onResetFilters={() => setFilters(DEFAULT_SEARCH_FILTERS)}
                onSubmitSearch={handleSubmitSearch}
              />
            </section>

            {/* Filtered Trip Search Results (shown immediately when any search criterion is active) */}
            {isSearchActive && (
              <SearchResultsView
                trips={filteredTrips}
                destinations={siteData.destinations}
                sortBy={filters.sortBy}
                onChangeSort={(sortBy) => setFilters((prev) => ({ ...prev, sortBy }))}
                onSelectDestination={handleSelectDestination}
                onInquireTrip={setInquiryTrip}
                onResetFilters={() => setFilters(DEFAULT_SEARCH_FILTERS)}
              />
            )}

            {/* 4x2 Seasonal Destinations Grid */}
            <DestinationGrid
              heading={siteData.company.seasonHeading}
              subheading={siteData.company.seasonSubheading}
              destinations={siteData.destinations}
              trips={siteData.trips}
              onSelectDestination={handleSelectDestination}
            />
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer
        id="site-footer"
        className="mt-12 border-t border-slate-200 bg-white"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <p className="font-display text-lg font-semibold text-slate-950">
              {siteData.company.companyName}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {siteData.company.officeLocation}
              <span aria-hidden="true"> · </span>
              <a
                href={`mailto:${siteData.company.contactEmail}`}
                className="hover:text-[#0F5C5C] hover:underline underline-offset-4"
              >
                {siteData.company.contactEmail}
              </a>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">{siteData.company.contactPhone}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-500">
            <button
              type="button"
              onClick={handleNavigateHome}
              className="hover:text-slate-900"
            >
              Seasonal Destinations
            </button>
            <button
              type="button"
              onClick={handleFocusSearch}
              className="hover:text-slate-900"
            >
              Trip Search
            </button>
            <button
              type="button"
              onClick={handlePrimaryTopBarAction}
              className="hover:text-slate-900"
            >
              {authStatus.isAuthenticated ? 'Client Studio' : 'Client Login'}
            </button>
          </div>
        </div>
      </footer>

      {inquiryTrip && (
        <InquiryModal
          trip={inquiryTrip}
          destination={inquiryDestination}
          onClose={() => setInquiryTrip(null)}
        />
      )}

      {showAuthModal && (
        <AuthModal
          authStatus={authStatus}
          onAuthenticated={handleAuthenticated}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}
