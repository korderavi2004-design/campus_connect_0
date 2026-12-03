import { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import type { ScoreBar, TrustLevel } from '../types';

export interface ApiCandidate {
  id: string;
  name: string;
  verificationLevel: TrustLevel;
  branch: string;
  year: string;
  college: string;
  area: string;
  city: string;
  budgetLabel: string;
  bio: string;
  avatar: string;
  highlights: Array<{ icon: string; label: string }>;
  tags: string[];
  score: number | null;
  insufficientData: boolean;
  bars: ScoreBar[];
  requestStatus: 'pending' | 'accepted' | 'declined' | null;
  requestDirection: 'outgoing' | 'incoming' | null;
  requestId: string | null;
}

interface RoommateDiscoveryViewProps {
  trustLevel: TrustLevel;
  candidates: ApiCandidate[];
  loading: boolean;
  trustGateMessage: string | null;
  onEditPreferences: () => void;
  onGoVerification: () => void;
  onSendRequest: (candidateId: string) => Promise<void>;
  onRespondRequest: (requestId: string, action: 'accept' | 'decline') => Promise<void>;
  onOpenReportModal: (candidate: ApiCandidate) => void;
  onOpenMessages: () => void;
}

const FILTER_CHIPS = [
  { id: 'city', label: 'Pune · Kothrud' },
  { id: 'mca', label: 'MCA / CS' },
  { id: 'budget', label: 'Budget: ₹8k–₹12k/mo' },
  { id: 'early', label: 'Early sleeper' },
  { id: 'veg', label: 'Vegetarian' },
];

export function RoommateDiscoveryView({
  trustLevel,
  candidates,
  loading,
  trustGateMessage,
  onEditPreferences,
  onGoVerification,
  onSendRequest,
  onRespondRequest,
  onOpenReportModal,
  onOpenMessages,
}: RoommateDiscoveryViewProps) {
  const [activeFilters, setActiveFilters] = useState<string[]>(['city']);
  const [selectedId, setSelectedId] = useState<string>('usr-ananya');
  const [sendingId, setSendingId] = useState<string | null>(null);

  if (trustLevel === 'L1' || trustGateMessage) {
    return (
      <main className="flex-1 max-w-5xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg text-light-on-surface text-balance">
            Find roommates before you arrive
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
            Roommate matching and requests require Level 2 admission-document approval.
          </p>
        </section>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg max-w-2xl">
          <div className="flex items-start gap-gutter-md">
            <span className="material-symbols-outlined text-headline-lg text-warning" aria-hidden="true">
              lock
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Level 2 verification required (HTTP 403 enforced)
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {trustGateMessage ||
                  'Your account is currently at Level 1 (Basic). Upload your admission proof in Verification Center and wait for moderator approval to unlock deterministic roommate matching.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
            <button
              type="button"
              onClick={onGoVerification}
              className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer"
            >
              Open Verification Center
            </button>
          </div>
        </div>
      </main>
    );
  }

  const filteredCandidates = candidates.filter((c) =>
    activeFilters.every((f) => c.tags.includes(f))
  );

  const selectedCandidate =
    filteredCandidates.find((c) => c.id === selectedId) ||
    filteredCandidates[0] ||
    candidates[0] ||
    null;

  function toggleChip(chipId: string) {
    setActiveFilters((prev) =>
      prev.includes(chipId) ? prev.filter((id) => id !== chipId) : [...prev, chipId]
    );
  }

  async function handleRequest(id: string) {
    setSendingId(id);
    try {
      await onSendRequest(id);
    } finally {
      setSendingId(null);
    }
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      {/* Page Title & Filter Bar */}
      <section className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg text-light-on-surface text-balance">
              Find roommates before you arrive
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
              Deterministic compatibility scores from your declared city, branch, budget, and lifestyle preferences.{' '}
              {trustLevel === 'L3' ? 'Level 3 verified access active.' : 'Level 2 admission access active.'}
            </p>
          </div>
          <div className="flex items-center gap-gutter-md shrink-0">
            <p className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              Showing {filteredCandidates.length} compatible student
              {filteredCandidates.length === 1 ? '' : 's'}
            </p>
            <button
              type="button"
              onClick={onEditPreferences}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md whitespace-nowrap hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                tune
              </span>
              <span>Edit preferences</span>
            </button>
          </div>
        </div>

        {/* Horizontal Filter Chips */}
        <div
          className="flex flex-wrap items-center gap-gutter-sm"
          role="group"
          aria-label="Filter roommate matches"
        >
          {FILTER_CHIPS.map((chip) => {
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

      {/* Split Master-Detail Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-36 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant animate-pulse"
              />
            ))}
          </div>
          <div className="lg:col-span-5 h-96 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant animate-pulse" />
        </div>
      ) : filteredCandidates.length === 0 ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col items-start gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            No students match every selected filter
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Clear one or more filter chips to broaden your roommate discovery results.
          </p>
          <button
            type="button"
            onClick={() => setActiveFilters([])}
            className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left Candidate List (7 columns) */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {filteredCandidates.map((cand) => {
              const isSelected = selectedCandidate?.id === cand.id;
              return (
                <div
                  key={cand.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(cand.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(cand.id);
                    }
                  }}
                  className={`bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col gap-gutter-lg cursor-pointer transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    isSelected
                      ? 'border-2 border-light-primary'
                      : 'border border-light-outline-variant hover:border-light-primary'
                  }`}
                >
                  <div className="flex items-start justify-between gap-gutter-lg">
                    <div className="flex items-center gap-gutter-lg min-w-0">
                      <SafeImage
                        src={cand.avatar}
                        alt={`Portrait of ${cand.name}`}
                        fallbackLabel={cand.name}
                        variant="avatar"
                        className="w-14 h-14 rounded-full object-cover border border-light-outline-variant shrink-0"
                      />
                      <div className="flex flex-col gap-gutter-xs min-w-0">
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <h2 className="font-title text-title-lg text-light-on-surface">
                            {cand.name}
                          </h2>
                          {cand.verificationLevel === 'L3' ? (
                            <span
                              role="status"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap"
                            >
                              <span
                                className="material-symbols-outlined text-label-md material-symbols-filled"
                                aria-hidden="true"
                              >
                                verified
                              </span>
                              <span>L3 Verified</span>
                            </span>
                          ) : (
                            <span
                              role="status"
                              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md whitespace-nowrap"
                            >
                              <span
                                className="material-symbols-outlined text-label-md material-symbols-filled"
                                aria-hidden="true"
                              >
                                fact_check
                              </span>
                              <span>L2 Approved</span>
                            </span>
                          )}
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {cand.branch} · {cand.year} · {cand.area} · {cand.budgetLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <span
                        className={`font-mono text-mono-lg tabular-nums ${
                          isSelected ? 'text-light-primary' : 'text-light-on-surface'
                        }`}
                      >
                        {cand.insufficientData ? '—' : cand.score}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {cand.insufficientData ? 'Incomplete' : 'of 100'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    {cand.highlights.map((hl) => (
                      <span
                        key={hl.label}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-md"
                      >
                        <span
                          className="material-symbols-outlined text-body-md text-light-secondary"
                          aria-hidden="true"
                        >
                          {hl.icon}
                        </span>
                        <span>{hl.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Score Inspector Panel (5 columns, sticky) */}
          {selectedCandidate && (
            <aside
              className="lg:col-span-5 lg:sticky lg:top-24 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-xl"
              aria-label="Compatibility score inspector"
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md min-w-0">
                  <SafeImage
                    src={selectedCandidate.avatar}
                    alt={`Portrait of ${selectedCandidate.name}`}
                    fallbackLabel={selectedCandidate.name}
                    variant="avatar"
                    className="w-16 h-16 rounded-full object-cover border border-light-outline-variant shrink-0"
                  />
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      {selectedCandidate.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {selectedCandidate.branch} · {selectedCandidate.year} · {selectedCandidate.college}
                    </p>
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-md bg-light-surface-container-low flex flex-col items-center shrink-0">
                  <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                    {selectedCandidate.insufficientData ? 'N/A' : selectedCandidate.score}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Match score
                  </span>
                </div>
              </div>

              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {selectedCandidate.bio}
              </p>

              {/* Deterministic Score Breakdown */}
              <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md text-light-on-surface">
                    Score breakdown
                  </h3>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Normalized weights
                  </span>
                </div>

                {selectedCandidate.insufficientData ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low rounded-md p-gutter-md">
                    Insufficient profile data to compare dimensions. Update your preferences to compute a normalized score.
                  </p>
                ) : (
                  <div className="flex flex-col gap-gutter-md">
                    {selectedCandidate.bars.map((bar) => {
                      const pct = Math.max(4, Math.min(100, Math.round((bar.score / bar.max) * 100)));
                      return (
                        <div key={bar.label} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between font-body text-body-sm">
                            <span className="text-light-on-surface">{bar.label}</span>
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              {bar.valueLabel}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                            <div
                              className="h-full rounded-full bg-light-secondary transition-[width] duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low rounded-md p-gutter-md text-pretty">
                  Scores reflect declared preferences only and do not guarantee safety. Missing fields are excluded rather than penalized.
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                {selectedCandidate.requestStatus === 'accepted' ? (
                  <button
                    type="button"
                    onClick={onOpenMessages}
                    className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded-full bg-success-container text-on-success-container font-label text-label-lg whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      chat_bubble
                    </span>
                    <span>Connected · Open chat</span>
                  </button>
                ) : selectedCandidate.requestStatus === 'pending' &&
                  selectedCandidate.requestDirection === 'incoming' &&
                  selectedCandidate.requestId ? (
                  <div className="flex-1 flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => onRespondRequest(selectedCandidate.requestId!, 'accept')}
                      className="flex-1 inline-flex items-center justify-center px-4 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
                    >
                      Accept request
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondRequest(selectedCandidate.requestId!, 'decline')}
                      className="px-4 py-3 rounded-full border border-light-outline-variant text-light-on-surface font-label text-label-md cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                ) : selectedCandidate.requestStatus === 'pending' ? (
                  <button
                    type="button"
                    disabled
                    className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded-full bg-light-surface-container-high text-light-outline font-label text-label-lg cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      check
                    </span>
                    <span>Request sent</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={sendingId === selectedCandidate.id}
                    onClick={() => handleRequest(selectedCandidate.id)}
                    className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 cursor-pointer disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      person_add
                    </span>
                    <span>
                      {sendingId === selectedCandidate.id
                        ? 'Sending...'
                        : 'Send roommate request'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenReportModal(selectedCandidate)}
                  aria-label={`Report or block ${selectedCandidate.name}`}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low hover:text-light-error transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    flag
                  </span>
                </button>
              </div>
            </aside>
          )}
        </section>
      )}
    </main>
  );
}
