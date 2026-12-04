import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  hashOtp,
  hmacIdFingerprint,
  signJwt,
  verifyJwt,
  verifyOtpHash,
} from '../../src/middlewares/auth.js';
import type { UserRecord } from '../../src/types/index.js';

const sampleUser: UserRecord = {
  id: 'usr-test',
  mobile: '+919876543210',
  role: 'student',
  trustLevel: 'L2',
  accountStatus: 'active',
  sessionVersion: 2,
  displayName: 'Test Student',
  initials: 'TS',
  createdAt: new Date().toISOString(),
};

describe('auth utilities', () => {
  it('signs and verifies a valid JWT', () => {
    const token = signJwt(sampleUser, 300);
    const payload = verifyJwt(token);
    assert.ok(payload);
    assert.equal(payload.sub, 'usr-test');
    assert.equal(payload.role, 'student');
    assert.equal(payload.sessionVersion, 2);
  });

  it('rejects tampered or expired JWTs', () => {
    const expired = signJwt(sampleUser, -10);
    assert.equal(verifyJwt(expired), null);

    const valid = signJwt(sampleUser, 300);
    const parts = valid.split('.');
    const tampered = `${parts[0]}.${parts[1]}.invalid_sig`;
    assert.equal(verifyJwt(tampered), null);
  });

  it('hashes and verifies OTPs with salt', () => {
    const salt = 'test-salt-123';
    const hash = hashOtp('482910', salt);
    assert.equal(verifyOtpHash('482910', salt, hash), true);
    assert.equal(verifyOtpHash('000000', salt, hash), false);
  });

  it('normalizes government ID before HMAC fingerprinting', () => {
    const h1 = hmacIdFingerprint('ab-1234 5678');
    const h2 = hmacIdFingerprint('AB12345678');
    assert.equal(h1, h2);
  });
});
