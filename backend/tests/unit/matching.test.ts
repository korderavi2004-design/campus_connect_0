import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeDeterministicMatch } from '../../src/services/matchingService.js';
import type { StudentProfileRecord } from '../../src/types/index.js';

function makeProfile(overrides: Partial<StudentProfileRecord> = {}): StudentProfileRecord {
  return {
    userId: 'usr-1',
    displayName: 'Student One',
    college: 'MIT-WPU',
    branch: 'MCA',
    year: 'Year 1',
    preferredCity: 'Pune',
    preferredArea: 'Kothrud',
    budgetMin: 8000,
    budgetMax: 12000,
    sleepSchedule: 'Early sleeper (10:30 PM)',
    foodPreference: 'Vegetarian',
    bio: '',
    avatar: '',
    verificationLevel: 'L2',
    highlights: [],
    tags: [],
    ...overrides,
  };
}

describe('computeDeterministicMatch', () => {
  it('returns identical deterministic scores for identical inputs', () => {
    const a = makeProfile({ userId: 'usr-a' });
    const b = makeProfile({ userId: 'usr-b', budgetMin: 9000, budgetMax: 11000 });
    const r1 = computeDeterministicMatch(a, b);
    const r2 = computeDeterministicMatch(a, b);
    assert.deepEqual(r1, r2);
    assert.equal(r1.insufficientData, false);
    assert.equal(r1.score, 90);
  });

  it('excludes missing preferences instead of penalizing them', () => {
    const a = makeProfile({
      userId: 'usr-a',
      preferredCity: 'Pune',
      preferredArea: 'Kothrud',
      branch: '',
      budgetMin: null,
      budgetMax: null,
      sleepSchedule: '',
      foodPreference: '',
    });
    const b = makeProfile({
      userId: 'usr-b',
      preferredCity: 'Pune',
      preferredArea: 'Kothrud',
    });
    const res = computeDeterministicMatch(a, b);
    assert.equal(res.insufficientData, false);
    assert.equal(res.bars.length, 1);
    assert.equal(res.score, 96);
  });

  it('returns insufficientData state when no dimensions can be compared', () => {
    const a = makeProfile({
      userId: 'usr-a',
      preferredCity: '',
      preferredArea: '',
      branch: '',
      budgetMin: null,
      budgetMax: null,
      sleepSchedule: '',
      foodPreference: '',
    });
    const b = makeProfile({
      userId: 'usr-b',
      preferredCity: '',
      preferredArea: '',
      branch: '',
      budgetMin: null,
      budgetMax: null,
      sleepSchedule: '',
      foodPreference: '',
    });
    const res = computeDeterministicMatch(a, b);
    assert.equal(res.insufficientData, true);
    assert.equal(res.score, null);
  });
});
