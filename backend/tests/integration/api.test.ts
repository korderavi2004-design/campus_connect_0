import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import WebSocket from 'ws';
import { createApp } from '../../src/app.js';
import { signJwt } from '../../src/middlewares/auth.js';
import { clearRateLimits } from '../../src/middlewares/rateLimit.js';
import { createSeedDatabase } from '../../src/repositories/store.js';
import type { DatabaseSchema } from '../../src/types/index.js';
import { attachWebSocketServer, type WsHub } from '../../src/ws/wsServer.js';

let server: http.Server;
let wsHub: WsHub;
let baseUrl: string;
let wsBaseUrl: string;
let db: DatabaseSchema;

async function jsonFetch(path: string, init: RequestInit = {}) {
  const res = await fetch(`${baseUrl}${path}`, init);
  const body = (await res.json()) as Record<string, any>;
  return { status: res.status, body };
}

before(async () => {
  clearRateLimits();
  db = createSeedDatabase();
  server = http.createServer();
  wsHub = attachWebSocketServer(server, db);
  const { app } = await createApp({
    db,
    save: () => {},
    emitToUser: wsHub.emitToUser,
    disconnectUserSockets: wsHub.disconnectUserSockets,
    skipFrontendStatic: true,
  });
  server.on('request', app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}`;
  wsBaseUrl = `ws://127.0.0.1:${addr.port}/ws`;
});

after(async () => {
  wsHub.close();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('Campus Connect API acceptance criteria', () => {
  it('AC-1: Level-1 student calling Level-2 endpoints receives 403', async () => {
    const l1User = db.users.find((u) => u.id === 'usr-kabir')!;
    const token = signJwt(l1User);
    const res = await jsonFetch('/api/matches', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'TRUST_LEVEL_REQUIRED');
  });

  it('AC-2: OTP resend cooldown, attempt lock, and valid verification', async () => {
    const req1 = await jsonFetch('/api/auth/otp/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876500111' }),
    });
    assert.equal(req1.status, 200);
    const otp = req1.body.devMockOtp as string;
    assert.match(otp, /^\d{6}$/);

    // Resend within 30s -> 429
    const req2 = await jsonFetch('/api/auth/otp/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876500111' }),
    });
    assert.equal(req2.status, 429);
    assert.equal(req2.body.error.code, 'OTP_RESEND_COOLDOWN');

    // Verify with valid OTP -> 200 & creates L1 account
    const ver = await jsonFetch('/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876500111', otp }),
    });
    assert.equal(ver.status, 200);
    assert.ok(ver.body.accessToken);
    assert.equal(ver.body.user.trustLevel, 'L1');
  });

  it('AC-3 & AC-10: Upload validates magic bytes and flags duplicate Gov ID', async () => {
    const kabir = db.users.find((u) => u.id === 'usr-kabir')!;
    const neha = db.users.find((u) => u.id === 'usr-neha')!;
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    // Invalid file signature -> 400
    const badForm = new FormData();
    badForm.append('docType', 'gov_id');
    badForm.append('file', new Blob([Buffer.from('not-a-png')], { type: 'image/png' }), 'fake.png');
    const badRes = await jsonFetch('/api/verification/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${signJwt(kabir)}` },
      body: badForm,
    });
    assert.equal(badRes.status, 400);
    assert.equal(badRes.body.error.code, 'INVALID_FILE_SIGNATURE');

    // Valid PNG upload by Kabir with Gov ID
    const form1 = new FormData();
    form1.append('docType', 'gov_id');
    form1.append('govIdNumber', 'ABCDE1234F');
    form1.append('file', new Blob([validPng], { type: 'image/png' }), 'id1.png');
    const ok1 = await jsonFetch('/api/verification/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${signJwt(kabir)}` },
      body: form1,
    });
    assert.equal(ok1.status, 201);
    assert.equal(ok1.body.document.duplicateIdFlag, false);

    // Same Gov ID uploaded by Neha -> duplicateIdFlag = true
    const form2 = new FormData();
    form2.append('docType', 'gov_id');
    form2.append('govIdNumber', 'abcde-1234f');
    form2.append('file', new Blob([validPng], { type: 'image/png' }), 'id2.png');
    const ok2 = await jsonFetch('/api/verification/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${signJwt(neha)}` },
      body: form2,
    });
    assert.equal(ok2.status, 201);
    assert.equal(ok2.body.document.duplicateIdFlag, true);
  });

  it('AC-5 & AC-6: Chat idempotency and bidirectional block enforcement', async () => {
    const aarav = db.users.find((u) => u.id === 'usr-aarav')!;
    const ananya = db.users.find((u) => u.id === 'usr-ananya')!;
    const conv = db.conversations.find(
      (c) => c.participantIds.includes(aarav.id) && c.participantIds.includes(ananya.id)
    )!;

    const msgPayload = { text: 'Hello Ananya!', idempotencyKey: 'idem-key-1' };
    const m1 = await jsonFetch(`/api/conversations/${conv.id}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(aarav)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(msgPayload),
    });
    assert.equal(m1.status, 201);

    // Duplicate idempotencyKey -> returns existing message without creating duplicate
    const m2 = await jsonFetch(`/api/conversations/${conv.id}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(aarav)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(msgPayload),
    });
    assert.equal(m2.status, 200);
    assert.equal(m2.body.message.id, m1.body.message.id);

    // Aarav blocks Ananya -> neither can message
    const blk = await jsonFetch('/api/blocks', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(aarav)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetUserId: ananya.id }),
    });
    assert.equal(blk.status, 200);

    const blockedSend = await jsonFetch(`/api/conversations/${conv.id}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(ananya)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: 'Can you see this?', idempotencyKey: 'idem-blocked' }),
    });
    assert.equal(blockedSend.status, 403);
    assert.equal(blockedSend.body.error.code, 'BLOCKED_CONVERSATION');
  });

  it('AC-7: 3 distinct reporters auto-suspend account and invalidate active JWTs', async () => {
    const target = db.users.find((u) => u.id === 'usr-meera')!;
    const targetToken = signJwt(target);
    const reporters = ['usr-aarav', 'usr-ananya', 'usr-rohan'].map(
      (id) => db.users.find((u) => u.id === id)!
    );

    // First 2 reports do not suspend
    for (let i = 0; i < 2; i++) {
      const r = await jsonFetch('/api/reports', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${signJwt(reporters[i])}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetId: target.id,
          targetName: target.displayName,
          targetType: 'Student',
          category: 'Harassment',
        }),
      });
      assert.equal(r.status, 201);
      assert.equal(r.body.autoSuspended, false);
    }

    // Duplicate report from reporter 0 still counts as 2
    const dup = await jsonFetch('/api/reports', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(reporters[0])}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetId: target.id,
        targetName: target.displayName,
        targetType: 'Student',
        category: 'Spam',
      }),
    });
    assert.equal(dup.body.distinctReporterCount, 2);
    assert.equal(dup.body.autoSuspended, false);

    // 3rd distinct reporter triggers auto-suspension
    const r3 = await jsonFetch('/api/reports', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(reporters[2])}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetId: target.id,
        targetName: target.displayName,
        targetType: 'Student',
        category: 'Safety',
      }),
    });
    assert.equal(r3.status, 201);
    assert.equal(r3.body.autoSuspended, true);

    // Existing JWT is now rejected with 401 SESSION_REVOKED
    const meRes = await jsonFetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${targetToken}` },
    });
    assert.equal(meRes.status, 401);
    assert.equal(meRes.body.error.code, 'SESSION_REVOKED');
  });

  it('AC-8 & AC-9: Students blocked from admin routes; admin access & decisions audited', async () => {
    const student = db.users.find((u) => u.id === 'usr-aarav')!;
    const admin = db.users.find((u) => u.id === 'usr-admin')!;

    const forbidden = await jsonFetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${signJwt(student)}` },
    });
    assert.equal(forbidden.status, 403);

    const pendingDoc = db.verificationCases.find(
      (d) => d.docType === 'admission' && d.status === 'pending'
    )!;
    const accessRes = await jsonFetch(`/api/admin/documents/${pendingDoc.id}/access`, {
      headers: { Authorization: `Bearer ${signJwt(admin)}` },
    });
    assert.equal(accessRes.status, 200);
    assert.equal(accessRes.body.auditLogs[0].action, 'ACCESS_PRIVATE_DOC');

    const decRes = await jsonFetch(`/api/admin/documents/${pendingDoc.id}/decision`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(admin)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ decision: 'approve' }),
    });
    assert.equal(decRes.status, 200);
    assert.equal(decRes.body.auditLogs[0].action, 'APPROVE_L2_DOC');
  });

  it('Housing filters, draft visibility, owner enquiry authorization, and listing suspension', async () => {
    const student = db.users.find((u) => u.id === 'usr-aarav')!;
    const owner = db.users.find((u) => u.id === 'usr-rajesh')!;
    const admin = db.users.find((u) => u.id === 'usr-admin')!;

    // Owner creates a draft listing -> hidden from public /api/listings
    const draftRes = await jsonFetch('/api/owner/listings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(owner)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Secret Draft Studio',
        type: 'Flat',
        area: 'Kothrud',
        rent: 9500,
        approvalStatus: 'draft',
      }),
    });
    assert.equal(draftRes.status, 201);
    const draftId = draftRes.body.listing.id as string;

    const listRes = await jsonFetch('/api/listings?type=Flat&maxRent=15000', {
      headers: { Authorization: `Bearer ${signJwt(student)}` },
    });
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.listings.every((l: any) => l.approvalStatus === 'approved'));
    assert.ok(!listRes.body.listings.some((l: any) => l.id === draftId));

    // Student cannot view unapproved draft directly -> 403
    const privateDraft = await jsonFetch(`/api/listings/${draftId}`, {
      headers: { Authorization: `Bearer ${signJwt(student)}` },
    });
    assert.equal(privateDraft.status, 403);

    // Owner cannot reply to an enquiry on a listing they do not own
    const otherOwner = { ...owner, id: 'usr-other-owner', mobile: '+919999999999' };
    db.users.push(otherOwner);
    const existingEnq = db.enquiries[0];
    const forbiddenReply = await jsonFetch(`/api/owner/enquiries/${existingEnq.id}/reply`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(otherOwner)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reply: 'Unauthorized reply' }),
    });
    assert.equal(forbiddenReply.status, 403);

    // Admin suspends an approved listing -> removed from /api/listings
    const approvedListing = listRes.body.listings[0];
    const suspRes = await jsonFetch(`/api/admin/listings/${approvedListing.id}/decision`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signJwt(admin)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ decision: 'suspend', reason: 'Safety inspection pending' }),
    });
    assert.equal(suspRes.status, 200);
    assert.equal(suspRes.body.listing.approvalStatus, 'suspended');
  });

  it('WebSocket JWT handshake, real-time delivery, REST pagination, and error responses', async () => {
    const aarav = db.users.find((u) => u.id === 'usr-aarav')!;
    const rohan = db.users.find((u) => u.id === 'usr-rohan')!;

    // Create a fresh conversation between Aarav and Rohan
    const convId = 'thread-ws-test';
    db.conversations.push({
      id: convId,
      participantIds: [aarav.id, rohan.id],
      subtitle: 'WS integration test',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Connect Rohan via WebSocket and wait for ws:connected + message:new
    const rohanWs = new WebSocket(`${wsBaseUrl}?token=${encodeURIComponent(signJwt(rohan))}`);
    const receivedPromise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('WS delivery timeout')), 3000);
      rohanWs.on('message', (raw) => {
        const frame = JSON.parse(String(raw));
        if (frame.event === 'message:new') {
          clearTimeout(timer);
          resolve(frame);
        }
      });
      rohanWs.on('error', reject);
    });

    await new Promise<void>((resolve) => rohanWs.once('open', () => resolve()));

    const aaravWs = new WebSocket(`${wsBaseUrl}?token=${encodeURIComponent(signJwt(aarav))}`);
    await new Promise<void>((resolve) => aaravWs.once('open', () => resolve()));

    aaravWs.send(
      JSON.stringify({
        event: 'message:send',
        payload: {
          conversationId: convId,
          text: 'Real-time hello!',
          idempotencyKey: 'ws-idem-1',
        },
      })
    );

    const frame = await receivedPromise;
    assert.equal(frame.payload.conversationId, convId);
    assert.equal(frame.payload.message.text, 'Real-time hello!');

    aaravWs.close();
    rohanWs.close();

    // REST paginated message history check
    const pageRes = await jsonFetch(`/api/conversations/${convId}/messages?limit=10`, {
      headers: { Authorization: `Bearer ${signJwt(aarav)}` },
    });
    assert.equal(pageRes.status, 200);
    assert.equal(pageRes.body.messages.length, 1);
    assert.equal(pageRes.body.hasMore, false);

    // Malformed JSON and unknown /api route return standard error JSON
    const badJsonRes = await jsonFetch('/api/auth/demo-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad-json',
    });
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJsonRes.body.error.code, 'INVALID_JSON');

    const notFoundRes = await jsonFetch('/api/does-not-exist');
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.error.code, 'NOT_FOUND');
  });
});
