interface TopBarProps {
  companyName: string;
  isAuthenticated: boolean;
  activeView: 'home' | 'destination' | 'admin';
  onNavigateHome: () => void;
  onFocusSearch: () => void;
  onOpenSchedulePreview: () => void;
  onScrollContact: () => void;
  onPrimaryAction: () => void;
}

export function TopBar({
  companyName,
  isAuthenticated,
  activeView,
  onNavigateHome,
  onFocusSearch,
  onOpenSchedulePreview,
  onScrollContact,
  onPrimaryAction,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap truncate max-w-[200px] sm:max-w-none shrink-0 hover:text-teal-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
        >
          {companyName}
        </button>

        {/* Zone 2: 4 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={onNavigateHome}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 ${
              activeView === 'home' ? 'text-slate-950 font-semibold' : ''
            }`}
          >
            Destinations
          </button>
          <button
            type="button"
            onClick={onFocusSearch}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4"
          >
            Search Trips
          </button>
          <button
            type="button"
            onClick={onOpenSchedulePreview}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 ${
              activeView === 'destination' ? 'text-slate-950 font-semibold' : ''
            }`}
          >
            3-Month Calendar
          </button>
          <button
            type="button"
            onClick={onScrollContact}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4"
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0B4646] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
          >
            {isAuthenticated
              ? activeView === 'admin'
                ? 'View Live Site'
                : 'Client Studio'
              : 'Client Login'}
          </button>
        </div>
      </div>
    </header>
  );
}
