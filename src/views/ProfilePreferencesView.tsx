import { useState, type FormEvent } from 'react';
import type { StudentProfile } from '../types';

interface ProfilePreferencesViewProps {
  profile: StudentProfile;
  onSaveProfile: (updated: Partial<StudentProfile>) => Promise<void>;
  onSavedNavigateRoommates: () => void;
}

export function ProfilePreferencesView({
  profile,
  onSaveProfile,
  onSavedNavigateRoommates,
}: ProfilePreferencesViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [college, setCollege] = useState(profile.college);
  const [branch, setBranch] = useState(profile.branch);
  const [year, setYear] = useState(profile.year);
  const [preferredCity, setPreferredCity] = useState(profile.preferredCity);
  const [preferredArea, setPreferredArea] = useState(profile.preferredArea);
  const [budgetMin, setBudgetMin] = useState(String(profile.budgetMin || ''));
  const [budgetMax, setBudgetMax] = useState(String(profile.budgetMax || ''));
  const [sleepSchedule, setSleepSchedule] = useState(profile.sleepSchedule);
  const [foodPreference, setFoodPreference] = useState(profile.foodPreference);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSaveProfile({
        displayName,
        college,
        branch,
        year,
        preferredCity,
        preferredArea,
        budgetMin: budgetMin ? Number(budgetMin) : 0,
        budgetMax: budgetMax ? Number(budgetMax) : 0,
        sleepSchedule,
        foodPreference,
      });
      setSavedBanner(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-xs">
        <h1 className="font-display text-display-lg text-light-on-surface text-balance">
          Profile &amp; roommate preferences
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
          Only safe discovery fields are shared with other students. Verification documents and phone numbers remain private.
        </p>
      </section>

      {savedBanner && (
        <div className="p-gutter-lg rounded-lg bg-success-container text-on-success-container flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm font-label text-label-md">
            <span className="material-symbols-outlined material-symbols-filled" aria-hidden="true">
              check_circle
            </span>
            <span>Preferences saved and deterministic roommate scores updated.</span>
          </div>
          <button
            type="button"
            onClick={onSavedNavigateRoommates}
            className="font-label text-label-md underline cursor-pointer"
          >
            View updated matches
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl items-start"
      >
        {/* Academic Profile */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Student profile
          </h2>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="display-name" className="font-label text-label-md text-light-on-surface">
              Display name
            </label>
            <input
              id="display-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="college" className="font-label text-label-md text-light-on-surface">
              College / Institution
            </label>
            <input
              id="college"
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="branch" className="font-label text-label-md text-light-on-surface">
                Branch / Course
              </label>
              <input
                id="branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="year" className="font-label text-label-md text-light-on-surface">
                Year
              </label>
              <select
                id="year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
              >
                <option value="Year 1 (Incoming)">Year 1 (Incoming)</option>
                <option value="Year 2">Year 2</option>
                <option value="Year 3">Year 3</option>
              </select>
            </div>
          </div>
        </section>

        {/* Roommate Preferences */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Matching preferences
          </h2>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="city" className="font-label text-label-md text-light-on-surface">
                Preferred city
              </label>
              <input
                id="city"
                type="text"
                value={preferredCity}
                onChange={(e) => setPreferredCity(e.target.value)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="area" className="font-label text-label-md text-light-on-surface">
                Preferred area
              </label>
              <input
                id="area"
                type="text"
                value={preferredArea}
                onChange={(e) => setPreferredArea(e.target.value)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="budget-min" className="font-label text-label-md text-light-on-surface">
                Min budget (₹/mo)
              </label>
              <input
                id="budget-min"
                type="number"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="budget-max" className="font-label text-label-md text-light-on-surface">
                Max budget (₹/mo)
              </label>
              <input
                id="budget-max"
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sleep" className="font-label text-label-md text-light-on-surface">
                Sleep schedule
              </label>
              <select
                id="sleep"
                value={sleepSchedule}
                onChange={(e) =>
                  setSleepSchedule(e.target.value as StudentProfile['sleepSchedule'])
                }
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
              >
                <option value="Early sleeper (10:30 PM)">Early sleeper (10:30 PM)</option>
                <option value="Flexible">Flexible</option>
                <option value="Night owl">Night owl</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="food" className="font-label text-label-md text-light-on-surface">
                Food preference
              </label>
              <select
                id="food"
                value={foodPreference}
                onChange={(e) =>
                  setFoodPreference(e.target.value as StudentProfile['foodPreference'])
                }
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="No preference">No preference</option>
              </select>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-light-outline-variant flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
            >
              <span>{saving ? 'Saving...' : 'Save preferences'}</span>
            </button>
          </div>
        </section>
      </form>
    </main>
  );
}
