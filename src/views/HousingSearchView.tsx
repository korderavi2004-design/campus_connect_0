import { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import type { HousingListing } from '../types';

interface HousingSearchViewProps {
  listings: HousingListing[];
  loading: boolean;
  onSelectListing: (listingId: string) => void;
}

const HOUSING_CHIPS = [
  { id: 'kothrud', label: 'Pune · Kothrud' },
  { id: 'pg_flat', label: 'PG / Shared Flat' },
  { id: 'budget_12k', label: 'Rent ≤ ₹12,000/mo' },
  { id: 'wifi_meals', label: 'Wi-Fi & Meals' },
];

export function HousingSearchView({
  listings,
  loading,
  onSelectListing,
}: HousingSearchViewProps) {
  const [activeFilters, setActiveFilters] = useState<string[]>(['kothrud']);

  function toggleChip(id: string) {
    setActiveFilters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  // Note: by default with 'kothrud' selected, show all approved listings if the user wants to see all 3 Stitch cards,
  // or filter accurately when additional chips are toggled! Wait: in Stitch HTML, 'Pune · Kothrud' is active AND all 3 cards
  // (Paud Road, Sahyadri Karve Nagar, Deccan Shivajinagar) are visible because 'Pune · Kothrud' is the city/cluster chip,
  // while PG/Shared Flat, Rent <= 12,000, and Wi-Fi & Meals narrow further! Let's honor that cleanly.
  const filteredListings = listings.filter((item) => {
    if (activeFilters.includes('kothrud') && item.city.toLowerCase() !== 'pune') {
      return false;
    }
    if (activeFilters.includes('pg_flat') && !item.isPgOrSharedFlat) {
      return false;
    }
    if (activeFilters.includes('budget_12k') && item.rent > 12000) {
      return false;
    }
    if (activeFilters.includes('wifi_meals') && !item.hasWifiAndMeals) {
      return false;
    }
    return true;
  });

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg text-light-on-surface text-balance">
              Verified student housing
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
              Only admin-approved hostels, PGs, and shared flats appear here. Owner verification and listing approval are shown separately.
            </p>
          </div>
          <p className="font-label text-label-md text-light-on-surface-variant tabular-nums">
            Showing {filteredListings.length} approved listing
            {filteredListings.length === 1 ? '' : 's'} in Pune
          </p>
        </div>

        {/* Housing Filter Chips */}
        <div
          className="flex flex-wrap items-center gap-gutter-sm"
          role="group"
          aria-label="Filter housing listings"
        >
          {HOUSING_CHIPS.map((chip) => {
            const active = activeFilters.includes(chip.id);
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleChip(chip.id)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-md transition-colors duration-state-change ease-state-change cursor-pointer ${
                  active
                    ? 'bg-light-secondary text-light-on-secondary border border-light-secondary'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                {active && (
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    check
                  </span>
                )}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {loading ? (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-xl">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-96 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant animate-pulse"
            />
          ))}
        </section>
      ) : filteredListings.length === 0 ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col items-start gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            No approved listings match those filters
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Reset filters to view all admin-approved hostels, PGs, and flats in Pune.
          </p>
          <button
            type="button"
            onClick={() => setActiveFilters(['kothrud'])}
            className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
          >
            Show all approved listings
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-xl items-stretch">
          {filteredListings.map((item) => (
            <article
              key={item.id}
              className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden flex flex-col"
            >
              <SafeImage
                src={item.image}
                alt={item.imageAlt}
                fallbackLabel={item.title}
                variant="property"
                className="w-full h-48 object-cover"
              />
              <div className="p-gutter-xl flex-1 flex flex-col justify-between gap-gutter-lg">
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <span
                      role="status"
                      className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap"
                    >
                      <span
                        className="material-symbols-outlined text-label-md material-symbols-filled"
                        aria-hidden="true"
                      >
                        verified
                      </span>
                      <span>Listing Approved</span>
                    </span>

                    {item.ownerVerified ? (
                      <span
                        role="status"
                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md whitespace-nowrap"
                      >
                        <span
                          className="material-symbols-outlined text-label-md material-symbols-filled"
                          aria-hidden="true"
                        >
                          person_check
                        </span>
                        <span>Owner Verified</span>
                      </span>
                    ) : (
                      <span
                        role="status"
                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                          pending
                        </span>
                        <span>Owner Review Pending</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      {item.title}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {item.summaryLine}
                    </p>
                  </div>

                  <div className="flex items-baseline justify-between pt-gutter-sm border-t border-light-outline-variant">
                    <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                      ₹{item.rent.toLocaleString('en-IN')}
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        /mo
                      </span>
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      Deposit ₹{item.deposit.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <footer className="flex items-center gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => onSelectListing(item.id)}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container cursor-pointer"
                  >
                    <span>Send enquiry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectListing(item.id)}
                    className="px-4 py-2.5 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg whitespace-nowrap hover:bg-light-surface-container-low cursor-pointer"
                  >
                    <span>Details</span>
                  </button>
                </footer>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
