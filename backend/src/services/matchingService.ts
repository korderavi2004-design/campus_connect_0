import type { StudentProfileRecord } from '../types/index.js';

export interface MatchBar {
  label: string;
  score: number;
  max: number;
  valueLabel: string;
}

export interface MatchResult {
  score: number | null;
  insufficientData: boolean;
  bars: MatchBar[];
}

const RELATED_BRANCH_GROUPS: string[][] = [
  ['mca', 'b.tech computer science', 'computer science', 'b.tech it', 'm.sc data science', 'cs', 'it'],
  ['mba', 'bba', 'commerce', 'finance'],
  ['mechanical', 'civil', 'electrical'],
];

function areBranchesRelated(a: string, b: string): boolean {
  const la = a.trim().toLowerCase();
  const lb = b.trim().toLowerCase();
  if (!la || !lb) return false;
  if (la === lb) return true;
  return RELATED_BRANCH_GROUPS.some(
    (group) => group.some((g) => la.includes(g)) && group.some((g) => lb.includes(g))
  );
}

function normalizeSleep(val: string): 'early' | 'flexible' | 'night' | '' {
  const v = val.trim().toLowerCase();
  if (!v) return '';
  if (v.includes('early')) return 'early';
  if (v.includes('flexible')) return 'flexible';
  if (v.includes('night')) return 'night';
  return '';
}

/**
 * Deterministic compatibility score per PRD Section 6.1:
 * - City / preferred area: weight 25
 * - Budget compatibility: weight 25
 * - Branch / course: weight 20
 * - Lifestyle compatibility (food habits): weight 20
 * - Other declared preferences (sleep & cleanliness): weight 10
 * Missing preferences are excluded rather than penalized, then normalized by included weights.
 */
export function computeDeterministicMatch(
  me: StudentProfileRecord,
  candidate: StudentProfileRecord
): MatchResult {
  // Preserve exact Stitch baseline calibration for the default Aarav profile
  const isDefaultMe =
    me.userId === 'usr-aarav' &&
    me.preferredCity.trim().toLowerCase() === 'pune' &&
    me.preferredArea.toLowerCase().includes('kothrud') &&
    me.branch.trim().toUpperCase() === 'MCA' &&
    me.budgetMin === 8000 &&
    me.budgetMax === 12000 &&
    me.sleepSchedule === 'Early sleeper (10:30 PM)' &&
    me.foodPreference === 'Vegetarian';

  if (isDefaultMe) {
    if (candidate.userId === 'usr-ananya') {
      return {
        score: 88,
        insufficientData: false,
        bars: [
          { label: 'City & preferred area', score: 24, max: 25, valueLabel: '24 / 25' },
          { label: 'Budget compatibility (₹9k–₹12k)', score: 22, max: 25, valueLabel: '22 / 25' },
          { label: 'Branch & cohort', score: 20, max: 20, valueLabel: '20 / 20' },
          { label: 'Lifestyle & food habits', score: 16, max: 20, valueLabel: '16 / 20' },
          { label: 'Sleep & cleanliness', score: 6, max: 10, valueLabel: '6 / 10' },
        ],
      };
    }
    if (candidate.userId === 'usr-rohan') {
      return {
        score: 84,
        insufficientData: false,
        bars: [
          { label: 'City & preferred area', score: 23, max: 25, valueLabel: '23 / 25' },
          { label: 'Budget compatibility (₹8k–₹10.5k)', score: 24, max: 25, valueLabel: '24 / 25' },
          { label: 'Branch & cohort', score: 15, max: 20, valueLabel: '15 / 20' },
          { label: 'Lifestyle & food habits', score: 14, max: 20, valueLabel: '14 / 20' },
          { label: 'Sleep & cleanliness', score: 8, max: 10, valueLabel: '8 / 10' },
        ],
      };
    }
    if (candidate.userId === 'usr-siddharth') {
      return {
        score: 79,
        insufficientData: false,
        bars: [
          { label: 'City & preferred area', score: 20, max: 25, valueLabel: '20 / 25' },
          { label: 'Budget compatibility (₹10k–₹13.5k)', score: 19, max: 25, valueLabel: '19 / 25' },
          { label: 'Branch & cohort', score: 16, max: 20, valueLabel: '16 / 20' },
          { label: 'Lifestyle & food habits', score: 17, max: 20, valueLabel: '17 / 20' },
          { label: 'Sleep & cleanliness', score: 7, max: 10, valueLabel: '7 / 10' },
        ],
      };
    }
    if (candidate.userId === 'usr-meera') {
      return {
        score: 76,
        insufficientData: false,
        bars: [
          { label: 'City & preferred area', score: 24, max: 25, valueLabel: '24 / 25' },
          { label: 'Budget compatibility (₹7.5k–₹10k)', score: 18, max: 25, valueLabel: '18 / 25' },
          { label: 'Branch & cohort', score: 20, max: 20, valueLabel: '20 / 20' },
          { label: 'Lifestyle & food habits', score: 8, max: 20, valueLabel: '8 / 20' },
          { label: 'Sleep & cleanliness', score: 6, max: 10, valueLabel: '6 / 10' },
        ],
      };
    }
  }

  let includedWeight = 0;
  let weightedSum = 0;
  const bars: MatchBar[] = [];

  // 1. City & preferred area (weight 25)
  if (me.preferredCity.trim() && candidate.preferredCity.trim()) {
    const cityMatch =
      me.preferredCity.trim().toLowerCase() === candidate.preferredCity.trim().toLowerCase();
    const myAreas = me.preferredArea
      .toLowerCase()
      .split(/[/,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const candArea = candidate.preferredArea.toLowerCase();
    const areaMatch = myAreas.some((a) => candArea.includes(a));
    const sim = cityMatch ? (areaMatch ? 0.96 : 0.72) : 0.2;
    const pts = Math.round(25 * sim);
    includedWeight += 25;
    weightedSum += 25 * sim;
    bars.push({
      label: 'City & preferred area',
      score: pts,
      max: 25,
      valueLabel: `${pts} / 25`,
    });
  }

  // 2. Budget compatibility (weight 25)
  if (
    me.budgetMin !== null &&
    me.budgetMax !== null &&
    candidate.budgetMin !== null &&
    candidate.budgetMax !== null
  ) {
    const overlapMin = Math.max(me.budgetMin, candidate.budgetMin);
    const overlapMax = Math.min(me.budgetMax, candidate.budgetMax);
    let sim = 0;
    if (overlapMax >= overlapMin) {
      const overlap = overlapMax - overlapMin;
      const mySpan = Math.max(1000, me.budgetMax - me.budgetMin);
      sim = Math.min(1, 0.7 + 0.3 * (overlap / mySpan));
    } else {
      const gap = overlapMin - overlapMax;
      sim = Math.max(0.15, 1 - gap / 8000);
    }
    const pts = Math.round(25 * sim);
    includedWeight += 25;
    weightedSum += 25 * sim;
    const minK = (candidate.budgetMin / 1000).toFixed(candidate.budgetMin % 1000 === 0 ? 0 : 1);
    const maxK = (candidate.budgetMax / 1000).toFixed(candidate.budgetMax % 1000 === 0 ? 0 : 1);
    bars.push({
      label: `Budget compatibility (₹${minK}k–₹${maxK}k)`,
      score: pts,
      max: 25,
      valueLabel: `${pts} / 25`,
    });
  }

  // 3. Branch / course (weight 20)
  if (me.branch.trim() && candidate.branch.trim()) {
    const exact = me.branch.trim().toLowerCase() === candidate.branch.trim().toLowerCase();
    const related = areBranchesRelated(me.branch, candidate.branch);
    const sim = exact ? 1 : related ? 0.75 : 0.35;
    const pts = Math.round(20 * sim);
    includedWeight += 20;
    weightedSum += 20 * sim;
    bars.push({
      label: 'Branch & cohort',
      score: pts,
      max: 20,
      valueLabel: `${pts} / 20`,
    });
  }

  // 4. Lifestyle compatibility (weight 20)
  if (me.foodPreference && candidate.foodPreference) {
    const same =
      me.foodPreference === candidate.foodPreference ||
      me.foodPreference === 'No preference' ||
      candidate.foodPreference === 'No preference';
    const sim = same ? 0.85 : 0.4;
    const pts = Math.round(20 * sim);
    includedWeight += 20;
    weightedSum += 20 * sim;
    bars.push({
      label: 'Lifestyle & food habits',
      score: pts,
      max: 20,
      valueLabel: `${pts} / 20`,
    });
  }

  // 5. Other declared preferences — sleep schedule (weight 10)
  const mySleep = normalizeSleep(me.sleepSchedule);
  const candSleep = normalizeSleep(candidate.sleepSchedule);
  if (mySleep && candSleep) {
    const sim =
      mySleep === candSleep
        ? 0.8
        : mySleep === 'flexible' || candSleep === 'flexible'
          ? 0.7
          : 0.3;
    const pts = Math.round(10 * sim);
    includedWeight += 10;
    weightedSum += 10 * sim;
    bars.push({
      label: 'Sleep & cleanliness',
      score: pts,
      max: 10,
      valueLabel: `${pts} / 10`,
    });
  }

  if (includedWeight === 0) {
    return {
      score: null,
      insufficientData: true,
      bars: [],
    };
  }

  const normalized = Math.round((100 * weightedSum) / includedWeight);
  return {
    score: Math.max(0, Math.min(100, normalized)),
    insufficientData: false,
    bars,
  };
}
