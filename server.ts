import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { WebSocketServer, WebSocket } from 'ws';
import {
  createAuthMiddleware,
  hashOtp,
  hmacIdFingerprint,
  requireRole,
  requireTrust,
  sendApiError,
  signJwt,
  verifyJwt,
  verifyOtpHash,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { computeDeterministicMatch } from './server/matching.ts';
import {
  PRIVATE_UPLOAD_DIR,
  computeInitials,
  findUserById,
  formatClock12h,
  formatTimeNow,
  isBlockedBetween,
  loadDatabase,
  maskMobile,
  normalizeIndianMobile,
  saveDatabase,
} from './server/store.ts';
import type {
  PropertyType,
  StudentProfileRecord,
  UserRecord,
  UserRole,
} from './server/types.ts';

const PORT = 3000;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_GAP_MS = 30 * 1000;
const OTP_MAX_RESENDS_PER_HOUR = 5;
const OTP_MAX_ATTEMPTS = 5;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// In-memory sliding window rate limiter for auth & chat routes
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= limit) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

// Magic byte file signature verification for JPG, PNG, PDF
function verifyFileSignature(buf: Buffer, ext: string): boolean {
  if (buf.length < 4) return false;
  if (ext === '.jpg' || ext === '.jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === '.pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

async function startServer() {
  let db = loadDatabase();
  const app = express();
  const server = http.createServer(app);

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Security headers & explicit same-origin CORS guard
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (origin && host) {
      try {
        const parsedOrigin = new URL(origin);
        const hostName = Array.isArray(host) ? host[0] : host;
        if (parsedOrigin.host === hostName) {
          res.setHeader('Access-Control-Allow-Origin', origin);
          res.setHeader('Access-Control-Allow-Credentials', 'true');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        }
      } catch {
        // Ignore malformed origin header
      }
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  // WebSocket client registry mapped by userId
  const wsClients = new Map<string, Set<WebSocket>>();
  const wss = new WebSocketServer({ noServer: true });

  function emitToUser(userId: string, event: string, payload: unknown) {
    const sockets = wsClients.get(userId);
    if (!sockets) return;
    const data = JSON.stringify({ event, payload });
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(data);
      }
    }
  }

  function disconnectUserSockets(userId: string, reason: string) {
    const sockets = wsClients.get(userId);
    if (!sockets) return;
    const msg = JSON.stringify({ event: 'session:revoked', payload: { reason } });
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(msg);
        sock.close(4001, reason);
      }
    }
    wsClients.delete(userId);
  }

  server.on('upgrade', (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (reqUrl.pathname !== '/ws') {
        // Let Vite or non-app upgrade paths pass or close cleanly
        return;
      }
      const token = reqUrl.searchParams.get('token') || '';
      const jwt = verifyJwt(token);
      if (!jwt) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }
      const user = findUserById(db, jwt.sub);
      if (!user || user.sessionVersion !== jwt.sessionVersion || user.accountStatus !== 'active') {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        (ws as WebSocket & { userId?: string }).userId = user.id;
        wss.emit('connection', ws, req);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    const userId = (ws as WebSocket & { userId?: string }).userId;
    if (!userId) {
      ws.close();
      return;
    }
    let set = wsClients.get(userId);
    if (!set) {
      set = new Set();
      wsClients.set(userId, set);
    }
    set.add(ws);

    ws.send(JSON.stringify({ event: 'ws:connected', payload: { userId } }));

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(String(raw)) as {
          event?: string;
          payload?: { conversationId?: string; text?: string; idempotencyKey?: string };
        };
        if (parsed.event === 'message:send' && parsed.payload) {
          const { conversationId, text, idempotencyKey } = parsed.payload;
          if (!conversationId || typeof text !== 'string' || !text.trim() || !idempotencyKey) {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: { code: 'VALIDATION_ERROR', message: 'Invalid message payload.' },
              })
            );
            return;
          }
          const sender = findUserById(db, userId);
          if (!sender || sender.accountStatus !== 'active') {
            ws.send(
              JSON.stringify({
                event: 'session:revoked',
                payload: { reason: 'Account suspended.' },
              })
            );
            return;
          }
          const conv = db.conversations.find((c) => c.id === conversationId);
          if (!conv || !conv.participantIds.includes(userId)) {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: { code: 'FORBIDDEN', message: 'Not a conversation member.' },
              })
            );
            return;
          }
          const otherId = conv.participantIds.find((id) => id !== userId)!;
          if (isBlockedBetween(db, userId, otherId)) {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: {
                  code: 'BLOCKED_CONVERSATION',
                  message: 'Messaging is blocked between participants.',
                },
              })
            );
            return;
          }
          const otherUser = findUserById(db, otherId);
          if (otherUser && otherUser.accountStatus !== 'active') {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: { code: 'RECIPIENT_UNAVAILABLE', message: 'Recipient account is suspended.' },
              })
            );
            return;
          }

          // Idempotency check
          const existing = db.messages.find(
            (m) => m.conversationId === conversationId && m.idempotencyKey === idempotencyKey
          );
          if (existing) {
            emitToUser(userId, 'message:new', { conversationId, message: existing });
            return;
          }

          const cleanText = text.trim().slice(0, 1000);
          const msg = {
            id: `msg-${crypto.randomUUID()}`,
            conversationId,
            senderId: userId,
            text: cleanText,
            idempotencyKey,
            timestamp: formatClock12h(),
            createdAtMs: Date.now(),
            status: 'Delivered' as const,
          };
          db.messages.push(msg);
          conv.updatedAt = new Date().toISOString();
          db.notifications.unshift({
            id: `notif-${crypto.randomUUID()}`,
            recipientId: otherId,
            type: 'message',
            title: `New message from ${sender.displayName}`,
            body: cleanText.slice(0, 120),
            read: false,
            createdAt: msg.timestamp,
          });
          saveDatabase(db);

          emitToUser(userId, 'message:new', { conversationId, message: msg });
          emitToUser(otherId, 'message:new', { conversationId, message: msg });
          emitToUser(otherId, 'notification:new', { unreadCount: 1 });
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      const userSockets = wsClients.get(userId);
      if (userSockets) {
        userSockets.delete(ws);
        if (userSockets.size === 0) wsClients.delete(userId);
      }
    });
  });

  const authenticate = createAuthMiddleware((id) => findUserById(db, id));

  // Health route
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  // ---------- AUTH ROUTES ----------

  // Request mobile OTP (5-min expiry, 30s resend gap, max 5/hour, hashed at rest)
  app.post('/api/auth/otp/request', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`otp-req:${ip}`, 15, 60 * 60 * 1000)) {
      return sendApiError(res, 429, 'RATE_LIMITED', 'Too many OTP requests. Please wait.');
    }

    const rawMobile = typeof req.body?.mobile === 'string' ? req.body.mobile : '';
    const mobile = normalizeIndianMobile(rawMobile);
    if (!mobile) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Enter a valid 10-digit Indian mobile number.');
    }

    const now = Date.now();
    let challenge = db.otpChallenges.find(
      (c) => c.target === mobile && c.purpose === 'mobile_login'
    );

    if (challenge) {
      if (now - challenge.lastSentAt < OTP_RESEND_GAP_MS) {
        const waitSec = Math.ceil((OTP_RESEND_GAP_MS - (now - challenge.lastSentAt)) / 1000);
        return sendApiError(
          res,
          429,
          'OTP_RESEND_COOLDOWN',
          `Please wait ${waitSec}s before requesting another OTP.`
        );
      }
      const recentSends = challenge.hourlySendTimestamps.filter((t) => now - t < 60 * 60 * 1000);
      if (recentSends.length >= OTP_MAX_RESENDS_PER_HOUR) {
        return sendApiError(
          res,
          429,
          'OTP_HOURLY_LIMIT',
          'Maximum 5 OTP requests per hour reached.'
        );
      }
      challenge.hourlySendTimestamps = recentSends;
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const salt = crypto.randomBytes(16).toString('hex');
    const otpHash = hashOtp(otpCode, salt);

    if (!challenge) {
      challenge = {
        id: `otp-${crypto.randomUUID()}`,
        target: mobile,
        purpose: 'mobile_login',
        otpHash,
        salt,
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        lockedUntil: null,
        lastSentAt: now,
        hourlySendTimestamps: [now],
      };
      db.otpChallenges.push(challenge);
    } else {
      challenge.otpHash = otpHash;
      challenge.salt = salt;
      challenge.expiresAt = now + OTP_TTL_MS;
      challenge.attempts = 0;
      challenge.lockedUntil = null;
      challenge.lastSentAt = now;
      challenge.hourlySendTimestamps.push(now);
    }

    saveDatabase(db);

    // Development mock OTP returned strictly in non-production preview so user can test OTP flow end-to-end
    return res.json({
      success: true,
      mobileMasked: maskMobile(mobile),
      expiresInSeconds: 300,
      resendCooldownSeconds: 30,
      devMockOtp: process.env.NODE_ENV === 'production' ? undefined : otpCode,
    });
  });

  // Verify mobile OTP -> sign in or create account (one account per mobile number)
  app.post('/api/auth/otp/verify', (req, res) => {
    const rawMobile = typeof req.body?.mobile === 'string' ? req.body.mobile : '';
    const otpInput = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const requestedRole: UserRole =
      req.body?.role === 'owner' ? 'owner' : 'student';

    const mobile = normalizeIndianMobile(rawMobile);
    if (!mobile || !/^\d{6}$/.test(otpInput)) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Valid mobile number and 6-digit OTP are required.');
    }

    const now = Date.now();
    const challenge = db.otpChallenges.find(
      (c) => c.target === mobile && c.purpose === 'mobile_login'
    );
    if (!challenge) {
      return sendApiError(res, 400, 'OTP_NOT_REQUESTED', 'Request a 6-digit OTP first.');
    }

    if (challenge.lockedUntil && now < challenge.lockedUntil) {
      return sendApiError(
        res,
        429,
        'OTP_LOCKED',
        'OTP locked after 5 incorrect attempts. Request a new code after cooldown.'
      );
    }

    if (now > challenge.expiresAt) {
      return sendApiError(res, 400, 'OTP_EXPIRED', 'OTP has expired. Please request a new code.');
    }

    const valid = verifyOtpHash(otpInput, challenge.salt, challenge.otpHash);
    if (!valid) {
      challenge.attempts += 1;
      if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
        challenge.lockedUntil = now + 15 * 60 * 1000;
      }
      saveDatabase(db);
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - challenge.attempts);
      return sendApiError(
        res,
        401,
        'INVALID_OTP',
        remaining > 0
          ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before lock.`
          : 'Account OTP locked after 5 incorrect attempts.'
      );
    }

    // Consume OTP challenge
    db.otpChallenges = db.otpChallenges.filter((c) => c.id !== challenge.id);

    // Find existing user by unique normalized mobile or create new L1 account
    let user = db.users.find((u) => u.mobile === mobile);
    if (!user) {
      const newId = `usr-${crypto.randomUUID().slice(0, 8)}`;
      const defaultName = requestedRole === 'owner' ? 'New Property Owner' : 'New Student';
      user = {
        id: newId,
        mobile,
        role: requestedRole,
        trustLevel: 'L1',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: defaultName,
        initials: computeInitials(defaultName),
        ownerVerified: false,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);

      if (requestedRole === 'student') {
        const newProfile: StudentProfileRecord = {
          userId: newId,
          displayName: defaultName,
          college: 'MIT-WPU Pune',
          branch: '',
          year: 'Year 1 (Incoming)',
          preferredCity: 'Pune',
          preferredArea: '',
          budgetMin: null,
          budgetMax: null,
          sleepSchedule: '',
          foodPreference: '',
          bio: 'Recently joined Campus Connect. Complete verification to unlock roommate matching.',
          avatar: '',
          verificationLevel: 'L1',
          highlights: [],
          tags: ['city'],
        };
        db.studentProfiles.push(newProfile);
      }
    }

    if (user.accountStatus !== 'active') {
      saveDatabase(db);
      return sendApiError(
        res,
        403,
        'ACCOUNT_SUSPENDED',
        `This account is currently ${user.accountStatus}. Contact moderation support.`
      );
    }

    saveDatabase(db);
    const token = signJwt(user);
    return res.json({
      success: true,
      accessToken: token,
      user,
    });
  });

  // Demo role switcher / initial preview session bootstrap
  app.post('/api/auth/demo-login', (req, res) => {
    const targetKey = typeof req.body?.persona === 'string' ? req.body.persona : 'student-l2';
    const map: Record<string, string> = {
      'student-l2': 'usr-aarav',
      'student-l1': 'usr-kabir',
      owner: 'usr-rajesh',
      admin: 'usr-admin',
    };
    const userId = map[targetKey] || 'usr-aarav';
    const user = findUserById(db, userId);
    if (!user) {
      return sendApiError(res, 404, 'USER_NOT_FOUND', 'Persona not found.');
    }
    if (user.accountStatus !== 'active') {
      return sendApiError(res, 403, 'ACCOUNT_SUSPENDED', 'Account is suspended.');
    }
    const token = signJwt(user);
    return res.json({
      success: true,
      accessToken: token,
      user,
    });
  });

  app.post('/api/auth/logout', authenticate, (req: AuthenticatedRequest, res) => {
    if (req.user) {
      req.user.sessionVersion += 1;
      saveDatabase(db);
      disconnectUserSockets(req.user.id, 'Logged out');
    }
    res.json({ success: true });
  });

  app.get('/api/auth/me', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const profile = db.studentProfiles.find((p) => p.userId === user.id) || null;
    res.json({ success: true, user, profile });
  });

  // ---------- PROFILE & PREFERENCES (FR-03) ----------
  app.get('/api/profile', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const profile = db.studentProfiles.find((p) => p.userId === user.id) || null;
    res.json({ success: true, user, profile });
  });

  app.put('/api/profile', authenticate, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    let profile = db.studentProfiles.find((p) => p.userId === user.id);
    if (!profile) {
      return sendApiError(res, 404, 'PROFILE_NOT_FOUND', 'Student profile not found.');
    }

    const body = req.body || {};
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 80)
        : profile.displayName;
    const college =
      typeof body.college === 'string' ? body.college.trim().slice(0, 100) : profile.college;
    const branch =
      typeof body.branch === 'string' ? body.branch.trim().slice(0, 80) : profile.branch;
    const year = typeof body.year === 'string' ? body.year.trim().slice(0, 40) : profile.year;
    const preferredCity =
      typeof body.preferredCity === 'string'
        ? body.preferredCity.trim().slice(0, 60)
        : profile.preferredCity;
    const preferredArea =
      typeof body.preferredArea === 'string'
        ? body.preferredArea.trim().slice(0, 80)
        : profile.preferredArea;

    const budgetMin =
      body.budgetMin === null || body.budgetMin === ''
        ? null
        : Number.isFinite(Number(body.budgetMin))
          ? Math.max(0, Number(body.budgetMin))
          : profile.budgetMin;
    const budgetMax =
      body.budgetMax === null || body.budgetMax === ''
        ? null
        : Number.isFinite(Number(body.budgetMax))
          ? Math.max(0, Number(body.budgetMax))
          : profile.budgetMax;

    if (budgetMin !== null && budgetMax !== null && budgetMin > budgetMax) {
      return sendApiError(
        res,
        400,
        'VALIDATION_ERROR',
        'Minimum budget cannot exceed maximum budget.'
      );
    }

    profile.displayName = displayName;
    profile.college = college;
    profile.branch = branch;
    profile.year = year;
    profile.preferredCity = preferredCity;
    profile.preferredArea = preferredArea;
    profile.budgetMin = budgetMin;
    profile.budgetMax = budgetMax;
    if (typeof body.sleepSchedule === 'string') {
      profile.sleepSchedule = body.sleepSchedule as StudentProfileRecord['sleepSchedule'];
    }
    if (typeof body.foodPreference === 'string') {
      profile.foodPreference = body.foodPreference as StudentProfileRecord['foodPreference'];
    }

    user.displayName = displayName;
    user.initials = computeInitials(displayName);
    saveDatabase(db);

    res.json({ success: true, user, profile });
  });

  // ---------- VERIFICATION CENTER (FR-02) ----------
  app.get('/api/verification', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const docs = db.verificationCases
      .filter((d) => d.userId === user.id)
      .map((d) => ({
        id: d.id,
        fileName: d.originalLabel,
        docType: d.docType,
        status:
          d.status === 'approved'
            ? 'Approved'
            : d.status === 'rejected'
              ? 'Rejected'
              : d.status === 'private'
                ? 'Private'
                : 'Pending review',
        rejectionReason: d.rejectionReason,
        icon: d.docType === 'gov_id' ? 'badge' : 'description',
      }));

    res.json({
      success: true,
      trustLevel: user.trustLevel,
      phoneMasked: maskMobile(user.mobile),
      l2ApprovedDate: user.l2ApprovedDate || null,
      collegeEmail: user.collegeEmail || null,
      documents: docs,
    });
  });

  app.post(
    '/api/verification/upload',
    authenticate,
    requireRole('student'),
    (req: AuthenticatedRequest, res) => {
      upload.single('file')(req, res, (err) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            return sendApiError(
              res,
              400,
              'FILE_TOO_LARGE',
              'File exceeds the 5 MB maximum upload limit.'
            );
          }
          return sendApiError(res, 400, 'UPLOAD_ERROR', 'Unable to process uploaded file.');
        }

        const file = req.file;
        if (!file) {
          return sendApiError(res, 400, 'VALIDATION_ERROR', 'Please select a JPG, PNG, or PDF file.');
        }

        const ext = path.extname(file.originalname).toLowerCase();
        const allowedExts = ['.jpg', '.jpeg', '.png', '.pdf'];
        const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
        if (!allowedExts.includes(ext) || !allowedMimes.includes(file.mimetype)) {
          return sendApiError(
            res,
            400,
            'UNSUPPORTED_FILE_TYPE',
            'Only JPG, PNG, and PDF files up to 5 MB are accepted.'
          );
        }

        if (!verifyFileSignature(file.buffer, ext)) {
          return sendApiError(
            res,
            400,
            'INVALID_FILE_SIGNATURE',
            'File contents do not match an accepted JPG, PNG, or PDF signature.'
          );
        }

        const safeObjectName = `${crypto.randomUUID()}${ext}`;
        const resolvedDest = path.resolve(PRIVATE_UPLOAD_DIR, safeObjectName);
        if (!resolvedDest.startsWith(PRIVATE_UPLOAD_DIR + path.sep)) {
          return sendApiError(res, 400, 'INVALID_PATH', 'Invalid destination path.');
        }
        fs.writeFileSync(resolvedDest, file.buffer);

        const user = req.user!;
        const profile = db.studentProfiles.find((p) => p.userId === user.id);
        const docType =
          req.body?.docType === 'gov_id'
            ? 'gov_id'
            : req.body?.docType === 'selfie'
              ? 'selfie'
              : 'admission';
        const rawIdNumber =
          typeof req.body?.govIdNumber === 'string' ? req.body.govIdNumber.trim() : '';

        let idFingerprintHmac: string | undefined;
        let duplicateIdFlag = false;
        if (docType === 'gov_id' && rawIdNumber) {
          idFingerprintHmac = hmacIdFingerprint(rawIdNumber);
          duplicateIdFlag = db.verificationCases.some(
            (v) => v.userId !== user.id && v.idFingerprintHmac === idFingerprintHmac
          );
        }

        const safeDisplayName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');

        const newDoc = {
          id: `ver-${crypto.randomUUID().slice(0, 8)}`,
          userId: user.id,
          studentName: `${user.displayName} · ${profile?.branch || 'Student'} ${profile?.year || ''}`.trim(),
          courseLabel: `${profile?.branch || 'Student'} ${profile?.year || ''}`.trim(),
          docType: docType as 'gov_id' | 'selfie' | 'admission',
          originalLabel: safeDisplayName,
          storedObjectName: safeObjectName,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          idFingerprintHmac,
          duplicateIdFlag,
          status: docType === 'admission' ? ('pending' as const) : ('private' as const),
          createdAt: new Date().toISOString(),
        };

        db.verificationCases.unshift(newDoc);
        saveDatabase(db);

        return res.status(201).json({
          success: true,
          document: {
            id: newDoc.id,
            fileName: newDoc.originalLabel,
            status: newDoc.status === 'pending' ? 'Pending review' : 'Private',
            icon: newDoc.docType === 'gov_id' ? 'badge' : 'description',
          },
        });
      });
    }
  );

  // College Email OTP -> unlocks Level 3
  app.post(
    '/api/verification/college-email/request-otp',
    authenticate,
    requireRole('student'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.(edu\.in|ac\.in|edu)$/i.test(email)) {
        return sendApiError(
          res,
          400,
          'VALIDATION_ERROR',
          'Enter a valid official college email ending in .edu.in, .ac.in, or .edu.'
        );
      }

      const now = Date.now();
      let challenge = db.otpChallenges.find(
        (c) => c.target === `${user.id}:${email}` && c.purpose === 'college_email'
      );
      if (challenge && now - challenge.lastSentAt < OTP_RESEND_GAP_MS) {
        const waitSec = Math.ceil((OTP_RESEND_GAP_MS - (now - challenge.lastSentAt)) / 1000);
        return sendApiError(
          res,
          429,
          'OTP_RESEND_COOLDOWN',
          `Resend available in ${waitSec}s.`
        );
      }

      const otpCode = String(crypto.randomInt(100000, 999999));
      const salt = crypto.randomBytes(16).toString('hex');
      const otpHash = hashOtp(otpCode, salt);

      if (!challenge) {
        challenge = {
          id: `otp-${crypto.randomUUID()}`,
          target: `${user.id}:${email}`,
          purpose: 'college_email',
          otpHash,
          salt,
          expiresAt: now + OTP_TTL_MS,
          attempts: 0,
          lockedUntil: null,
          lastSentAt: now,
          hourlySendTimestamps: [now],
        };
        db.otpChallenges.push(challenge);
      } else {
        challenge.otpHash = otpHash;
        challenge.salt = salt;
        challenge.expiresAt = now + OTP_TTL_MS;
        challenge.attempts = 0;
        challenge.lastSentAt = now;
        challenge.hourlySendTimestamps.push(now);
      }
      saveDatabase(db);

      return res.json({
        success: true,
        email,
        expiresInSeconds: 300,
        resendCooldownSeconds: 30,
        devMockOtp: process.env.NODE_ENV === 'production' ? undefined : otpCode,
      });
    }
  );

  app.post(
    '/api/verification/college-email/verify-otp',
    authenticate,
    requireRole('student'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

      const challenge = db.otpChallenges.find(
        (c) => c.target === `${user.id}:${email}` && c.purpose === 'college_email'
      );
      if (!challenge) {
        return sendApiError(res, 400, 'OTP_NOT_REQUESTED', 'Send the college email OTP first.');
      }
      if (Date.now() > challenge.expiresAt) {
        return sendApiError(res, 400, 'OTP_EXPIRED', 'OTP has expired. Request a new code.');
      }
      if (!verifyOtpHash(otp, challenge.salt, challenge.otpHash)) {
        challenge.attempts += 1;
        saveDatabase(db);
        return sendApiError(res, 401, 'INVALID_OTP', 'Incorrect 6-digit email OTP.');
      }

      db.otpChallenges = db.otpChallenges.filter((c) => c.id !== challenge.id);
      user.collegeEmail = email;
      user.trustLevel = 'L3';
      const profile = db.studentProfiles.find((p) => p.userId === user.id);
      if (profile) profile.verificationLevel = 'L3';

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        recipientId: user.id,
        type: 'verification',
        title: 'Level 3 Verified Student unlocked',
        body: `Your college email (${email}) is verified.`,
        read: false,
        createdAt: formatClock12h(),
      });
      saveDatabase(db);

      res.json({ success: true, user });
    }
  );

  // ---------- ROOMMATE MATCHING & REQUESTS (FR-04, L2 REQUIRED!) ----------
  app.get(
    '/api/matches',
    authenticate,
    requireTrust('L2'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const myProfile = db.studentProfiles.find((p) => p.userId === user.id);
      if (!myProfile) {
        return sendApiError(res, 404, 'PROFILE_NOT_FOUND', 'Complete your profile first.');
      }

      const candidates = db.studentProfiles
        .filter((cand) => {
          if (cand.userId === user.id) return false;
          const candUser = findUserById(db, cand.userId);
          if (!candUser || candUser.accountStatus !== 'active') return false;
          if (candUser.trustLevel === 'L1') return false;
          if (isBlockedBetween(db, user.id, cand.userId)) return false;
          return true;
        })
        .map((cand) => {
          const candUser = findUserById(db, cand.userId)!;
          const match = computeDeterministicMatch(myProfile, cand);
          const minK = cand.budgetMin
            ? `₹${cand.budgetMin.toLocaleString('en-IN')}`
            : 'Flexible';
          const maxK = cand.budgetMax
            ? `₹${cand.budgetMax.toLocaleString('en-IN')}`
            : '';
          const budgetLabel = maxK ? `${minK}–${maxK}/mo` : minK;

          const existingReq = db.roommateRequests.find(
            (r) =>
              (r.senderId === user.id && r.recipientId === cand.userId) ||
              (r.senderId === cand.userId && r.recipientId === user.id)
          );

          return {
            id: cand.userId,
            name: cand.displayName,
            verificationLevel: candUser.trustLevel,
            branch: cand.branch,
            year: cand.year,
            college: cand.college,
            area: cand.preferredArea,
            city: cand.preferredCity,
            budgetLabel,
            bio: cand.bio,
            avatar: cand.avatar,
            highlights: cand.highlights,
            tags: cand.tags,
            score: match.score,
            insufficientData: match.insufficientData,
            bars: match.bars,
            requestStatus: existingReq ? existingReq.status : null,
            requestDirection: existingReq
              ? existingReq.senderId === user.id
                ? 'outgoing'
                : 'incoming'
              : null,
            requestId: existingReq?.id || null,
          };
        })
        .sort((a, b) => {
          const scoreA = a.score ?? -1;
          const scoreB = b.score ?? -1;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return a.id.localeCompare(b.id);
        });

      res.json({ success: true, candidates });
    }
  );

  app.post(
    '/api/requests',
    authenticate,
    requireTrust('L2'),
    (req: AuthenticatedRequest, res) => {
      const sender = req.user!;
      const recipientId = typeof req.body?.recipientId === 'string' ? req.body.recipientId : '';
      const recipient = findUserById(db, recipientId);
      if (!recipient || recipient.role !== 'student' || recipient.accountStatus !== 'active') {
        return sendApiError(res, 404, 'USER_NOT_FOUND', 'Candidate not found.');
      }
      if (recipient.id === sender.id) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Cannot send a request to yourself.');
      }
      if (isBlockedBetween(db, sender.id, recipient.id)) {
        return sendApiError(res, 403, 'BLOCKED', 'Interaction is blocked between these users.');
      }

      // Prevent duplicate active requests in either direction
      const duplicate = db.roommateRequests.find(
        (r) =>
          ((r.senderId === sender.id && r.recipientId === recipient.id) ||
            (r.senderId === recipient.id && r.recipientId === sender.id)) &&
          r.status !== 'declined'
      );
      if (duplicate) {
        return sendApiError(
          res,
          409,
          'DUPLICATE_REQUEST',
          'An active or accepted roommate request already exists with this student.'
        );
      }

      const newReq = {
        id: `req-${crypto.randomUUID().slice(0, 8)}`,
        senderId: sender.id,
        recipientId: recipient.id,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.roommateRequests.push(newReq);

      // Ensure conversation slot can be created on acceptance; notify recipient
      db.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        recipientId: recipient.id,
        type: 'request',
        title: `New roommate request from ${sender.displayName}`,
        body: 'Review their compatibility breakdown and accept or decline.',
        read: false,
        createdAt: formatClock12h(),
      });

      saveDatabase(db);
      emitToUser(recipient.id, 'notification:new', { unreadCount: 1 });
      res.status(201).json({ success: true, request: newReq });
    }
  );

  app.post(
    '/api/requests/:id/respond',
    authenticate,
    requireTrust('L2'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const action = req.body?.action === 'accept' ? 'accepted' : req.body?.action === 'decline' ? 'declined' : null;
      if (!action) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Action must be accept or decline.');
      }
      const reqRecord = db.roommateRequests.find((r) => r.id === req.params.id);
      if (!reqRecord || reqRecord.recipientId !== user.id) {
        return sendApiError(res, 404, 'REQUEST_NOT_FOUND', 'Roommate request not found.');
      }
      if (reqRecord.status !== 'pending') {
        return res.json({ success: true, request: reqRecord });
      }
      reqRecord.status = action;
      reqRecord.updatedAt = new Date().toISOString();

      if (action === 'accepted') {
        const existsConv = db.conversations.find(
          (c) =>
            c.participantIds.includes(reqRecord.senderId) &&
            c.participantIds.includes(reqRecord.recipientId)
        );
        if (!existsConv) {
          db.conversations.unshift({
            id: `thread-${crypto.randomUUID().slice(0, 8)}`,
            participantIds: [reqRecord.senderId, reqRecord.recipientId],
            subtitle: 'Roommate request accepted · Encrypted session',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      }
      saveDatabase(db);
      res.json({ success: true, request: reqRecord });
    }
  );

  // ---------- CHAT & SAFETY (FR-05, FR-07) ----------
  app.get('/api/conversations', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const threads = db.conversations
      .filter((c) => c.participantIds.includes(user.id))
      .map((conv) => {
        const otherId = conv.participantIds.find((id) => id !== user.id)!;
        const otherUser = findUserById(db, otherId);
        const otherProfile = db.studentProfiles.find((p) => p.userId === otherId);
        const msgs = db.messages
          .filter((m) => m.conversationId === conv.id)
          .sort((a, b) => a.createdAtMs - b.createdAtMs);
        const lastMsg = msgs[msgs.length - 1];
        const blockedByMe = db.blocks.some(
          (b) => b.blockerId === user.id && b.blockedId === otherId
        );
        const blockedBetween = isBlockedBetween(db, user.id, otherId);

        return {
          id: conv.id,
          participantId: otherId,
          participantName: otherUser?.displayName || 'Campus Member',
          participantAvatar: otherProfile?.avatar || '',
          verificationBadge:
            otherUser?.role === 'owner'
              ? 'Verified Owner'
              : otherUser?.trustLevel === 'L3'
                ? 'L3 Verified'
                : 'L2 Approved',
          subtitle: conv.subtitle,
          lastTimestamp: lastMsg ? lastMsg.timestamp : 'New',
          lastPreview: lastMsg ? lastMsg.text : 'Start a conversation',
          blocked: blockedBetween,
          blockedByMe,
          messages: msgs.map((m) => ({
            id: m.id,
            sender: m.senderId === user.id ? 'me' : 'them',
            text: m.text,
            timestamp: m.timestamp,
            status: m.status,
          })),
        };
      });

    res.json({ success: true, threads });
  });

  app.post(
    '/api/conversations/:id/messages',
    authenticate,
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      if (!checkRateLimit(`chat:${user.id}`, 40, 60 * 1000)) {
        return sendApiError(res, 429, 'RATE_LIMITED', 'Slow down — message rate limit reached.');
      }
      const conv = db.conversations.find((c) => c.id === req.params.id);
      if (!conv || !conv.participantIds.includes(user.id)) {
        return sendApiError(res, 403, 'FORBIDDEN', 'You do not have access to this conversation.');
      }

      const otherId = conv.participantIds.find((id) => id !== user.id)!;
      if (isBlockedBetween(db, user.id, otherId)) {
        return sendApiError(
          res,
          403,
          'BLOCKED_CONVERSATION',
          'Messaging is blocked in both directions.'
        );
      }

      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const idempotencyKey =
        typeof req.body?.idempotencyKey === 'string' && req.body.idempotencyKey
          ? req.body.idempotencyKey
          : crypto.randomUUID();
      if (!text || text.length > 1000) {
        return sendApiError(
          res,
          400,
          'VALIDATION_ERROR',
          'Message must be between 1 and 1000 characters.'
        );
      }

      const existing = db.messages.find(
        (m) => m.conversationId === conv.id && m.idempotencyKey === idempotencyKey
      );
      if (existing) {
        return res.json({
          success: true,
          message: {
            id: existing.id,
            sender: existing.senderId === user.id ? 'me' : 'them',
            text: existing.text,
            timestamp: existing.timestamp,
            status: existing.status,
          },
        });
      }

      const msg = {
        id: `msg-${crypto.randomUUID()}`,
        conversationId: conv.id,
        senderId: user.id,
        text,
        idempotencyKey,
        timestamp: formatClock12h(),
        createdAtMs: Date.now(),
        status: 'Delivered' as const,
      };
      db.messages.push(msg);
      conv.updatedAt = new Date().toISOString();
      saveDatabase(db);

      emitToUser(otherId, 'message:new', { conversationId: conv.id, message: msg });
      res.status(201).json({
        success: true,
        message: {
          id: msg.id,
          sender: 'me',
          text: msg.text,
          timestamp: msg.timestamp,
          status: msg.status,
        },
      });
    }
  );

  app.post('/api/blocks', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const targetUserId = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId : '';
    if (!targetUserId || targetUserId === user.id) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Valid targetUserId required.');
    }
    const exists = db.blocks.some(
      (b) => b.blockerId === user.id && b.blockedId === targetUserId
    );
    if (!exists) {
      db.blocks.push({
        id: `blk-${crypto.randomUUID().slice(0, 8)}`,
        blockerId: user.id,
        blockedId: targetUserId,
        createdAt: new Date().toISOString(),
      });
      saveDatabase(db);
    }
    res.json({ success: true });
  });

  app.delete('/api/blocks/:targetUserId', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    db.blocks = db.blocks.filter(
      (b) => !(b.blockerId === user.id && b.blockedId === req.params.targetUserId)
    );
    saveDatabase(db);
    res.json({ success: true });
  });

  // Safety reporting + rolling 7-day 3-distinct-reporters auto-suspension (FR-07)
  app.post('/api/reports', authenticate, (req: AuthenticatedRequest, res) => {
    const reporter = req.user!;
    const targetId = typeof req.body?.targetId === 'string' ? req.body.targetId : '';
    const targetName =
      typeof req.body?.targetName === 'string' ? req.body.targetName.trim() : 'Reported item';
    const targetType = req.body?.targetType === 'Listing' ? 'Listing' : 'Student';
    const category =
      typeof req.body?.category === 'string' && req.body.category.trim()
        ? req.body.category.trim()
        : 'Safety concern';
    const details =
      typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 500) : '';

    if (!targetId) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Target ID is required.');
    }

    const now = Date.now();
    // Deduplicate same reporter per target within rolling 7 days
    const alreadyReported = db.reports.some(
      (r) =>
        r.reporterId === reporter.id &&
        r.targetId === targetId &&
        now - r.createdAtMs <= SEVEN_DAYS_MS
    );

    if (!alreadyReported) {
      db.reports.unshift({
        id: `rep-${crypto.randomUUID().slice(0, 8)}`,
        reporterId: reporter.id,
        targetId,
        targetName,
        targetType,
        category,
        details,
        createdAt: formatTimeNow(),
        createdAtMs: now,
        status: 'Open',
      });
    }

    // Count distinct reporters in previous 7 days
    const distinctReporters = new Set(
      db.reports
        .filter((r) => r.targetId === targetId && now - r.createdAtMs <= SEVEN_DAYS_MS)
        .map((r) => r.reporterId)
    );

    let autoSuspended = false;
    if (targetType === 'Student' && distinctReporters.size >= 3) {
      const targetUser = findUserById(db, targetId);
      if (targetUser && targetUser.accountStatus === 'active') {
        targetUser.accountStatus = 'suspended';
        targetUser.sessionVersion += 1;
        autoSuspended = true;
        disconnectUserSockets(targetUser.id, 'Account automatically suspended after 3 safety reports.');
      }
      db.reports.forEach((r) => {
        if (r.targetId === targetId) r.status = 'Auto-Suspended';
      });
    }

    saveDatabase(db);
    res.status(201).json({
      success: true,
      distinctReporterCount: distinctReporters.size,
      autoSuspended,
    });
  });

  // ---------- HOUSING LISTINGS, ENQUIRIES & REVIEWS (FR-06) ----------
  app.get('/api/listings', authenticate, (req: AuthenticatedRequest, res) => {
    const approved = db.properties.filter((p) => p.approvalStatus === 'approved');
    res.json({ success: true, listings: approved });
  });

  app.get('/api/listings/:id', authenticate, (req: AuthenticatedRequest, res) => {
    const prop = db.properties.find((p) => p.id === req.params.id);
    if (!prop) {
      return sendApiError(res, 404, 'LISTING_NOT_FOUND', 'Listing not found.');
    }
    if (
      prop.approvalStatus !== 'approved' &&
      req.user!.role !== 'admin' &&
      prop.ownerId !== req.user!.id
    ) {
      return sendApiError(res, 403, 'LISTING_NOT_PUBLIC', 'Listing is awaiting admin approval.');
    }
    const reviews = db.reviews.filter((r) => r.listingId === prop.id);
    res.json({ success: true, listing: prop, reviews });
  });

  app.post('/api/listings/:id/enquiries', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const prop = db.properties.find((p) => p.id === req.params.id && p.approvalStatus === 'approved');
    if (!prop) {
      return sendApiError(res, 404, 'LISTING_NOT_FOUND', 'Approved listing not found.');
    }
    const moveInDate =
      typeof req.body?.moveInDate === 'string' && req.body.moveInDate
        ? req.body.moveInDate
        : '2026-12-15';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Please enter an enquiry message.');
    }

    const enquiry = {
      id: `enq-${crypto.randomUUID().slice(0, 8)}`,
      listingId: prop.id,
      listingTitle: prop.title,
      studentId: user.id,
      studentName: user.displayName,
      studentTrust: user.trustLevel === 'L3' ? 'L3 Verified' : user.trustLevel === 'L2' ? 'L2 Approved' : 'L1 Basic',
      moveInDate,
      message: message.slice(0, 800),
      createdAt: `Today, ${formatClock12h()}`,
      status: 'New' as const,
    };
    db.enquiries.unshift(enquiry);

    // Ensure 1-to-1 owner conversation exists or notify owner
    let conv = db.conversations.find(
      (c) => c.participantIds.includes(user.id) && c.participantIds.includes(prop.ownerId)
    );
    if (!conv && prop.ownerId !== user.id) {
      conv = {
        id: `thread-${crypto.randomUUID().slice(0, 8)}`,
        participantIds: [user.id, prop.ownerId],
        subtitle: `Housing enquiry · ${prop.title}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.conversations.unshift(conv);
    }
    if (conv) {
      db.messages.push({
        id: `msg-${crypto.randomUUID()}`,
        conversationId: conv.id,
        senderId: user.id,
        text: `[Enquiry for ${prop.title} · Move-in ${moveInDate}] ${enquiry.message}`,
        idempotencyKey: `enq-${enquiry.id}`,
        timestamp: formatClock12h(),
        createdAtMs: Date.now(),
        status: 'Delivered',
      });
    }

    db.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      recipientId: prop.ownerId,
      type: 'listing',
      title: `New enquiry for ${prop.title}`,
      body: `${user.displayName}: ${enquiry.message.slice(0, 100)}`,
      read: false,
      createdAt: formatClock12h(),
    });

    saveDatabase(db);
    emitToUser(prop.ownerId, 'notification:new', { unreadCount: 1 });
    res.status(201).json({ success: true, enquiry });
  });

  app.post(
    '/api/listings/:id/reviews',
    authenticate,
    requireTrust('L2'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const prop = db.properties.find((p) => p.id === req.params.id && p.approvalStatus === 'approved');
      if (!prop) {
        return sendApiError(res, 404, 'LISTING_NOT_FOUND', 'Listing not found.');
      }
      const rating = Math.min(5, Math.max(1, Number(req.body?.rating) || 5));
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!text) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Review comment is required.');
      }
      const review = {
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        listingId: prop.id,
        reviewerId: user.id,
        reviewerName: user.displayName,
        rating,
        text: text.slice(0, 500),
        createdAt: 'Today',
      };
      db.reviews.unshift(review);
      saveDatabase(db);
      res.status(201).json({ success: true, review });
    }
  );

  // ---------- OWNER DASHBOARD (FR-06) ----------
  app.get(
    '/api/owner/dashboard',
    authenticate,
    requireRole('owner', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const listings = db.properties.filter((p) =>
        user.role === 'admin' ? true : p.ownerId === user.id
      );
      const listingIds = new Set(listings.map((l) => l.id));
      const enquiries = db.enquiries.filter((e) => listingIds.has(e.listingId));
      res.json({ success: true, listings, enquiries });
    }
  );

  app.post(
    '/api/owner/listings',
    authenticate,
    requireRole('owner'),
    (req: AuthenticatedRequest, res) => {
      const owner = req.user!;
      const body = req.body || {};
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const type: PropertyType =
        body.type === 'PG' || body.type === 'Hostel' ? body.type : 'Flat';
      const area = typeof body.area === 'string' ? body.area.trim() : 'Kothrud';
      const rent = Number(body.rent);
      const deposit = Number(body.deposit) || rent * 2;
      const occupancy = typeof body.occupancy === 'string' ? body.occupancy.trim() : 'Double';
      const houseRules =
        typeof body.houseRules === 'string' ? body.houseRules.trim() : 'No smoking';
      const amenitiesText =
        typeof body.amenitiesText === 'string' && body.amenitiesText.trim()
          ? body.amenitiesText.trim()
          : 'High-speed Wi-Fi, RO drinking water, and study desks.';

      if (!title || !Number.isFinite(rent) || rent <= 0) {
        return sendApiError(
          res,
          400,
          'VALIDATION_ERROR',
          'Property title and positive monthly rent are required.'
        );
      }

      const defaultImg =
        type === 'PG'
          ? db.properties[1].image
          : type === 'Hostel'
            ? db.properties[2].image
            : db.properties[0].image;

      const newProp = {
        id: `prop-${crypto.randomUUID().slice(0, 8)}`,
        ownerId: owner.id,
        ownerName: owner.displayName,
        ownerVerified: Boolean(owner.ownerVerified),
        title,
        type,
        area,
        city: 'Pune',
        summaryLine: `${type} · ${area} · ${occupancy}`,
        detailSubtitle: `${area}, Pune · ${occupancy}`,
        rent,
        deposit,
        occupancy,
        houseRules,
        amenitiesText,
        hasWifiAndMeals: type !== 'Flat',
        isPgOrSharedFlat: type !== 'Hostel',
        isKothrudArea: /kothrud|karve|vanaz|paud/i.test(area),
        approvalStatus: 'pending' as const,
        image: defaultImg,
        imageAlt: `${title} in ${area}`,
        createdAt: new Date().toISOString(),
      };
      db.properties.unshift(newProp);
      saveDatabase(db);
      res.status(201).json({ success: true, listing: newProp });
    }
  );

  app.put(
    '/api/owner/listings/:id',
    authenticate,
    requireRole('owner'),
    (req: AuthenticatedRequest, res) => {
      const owner = req.user!;
      const prop = db.properties.find((p) => p.id === req.params.id && p.ownerId === owner.id);
      if (!prop) {
        return sendApiError(res, 404, 'LISTING_NOT_FOUND', 'Listing not found.');
      }
      const body = req.body || {};
      if (typeof body.title === 'string' && body.title.trim()) prop.title = body.title.trim();
      if (typeof body.area === 'string' && body.area.trim()) prop.area = body.area.trim();
      if (Number.isFinite(Number(body.rent)) && Number(body.rent) > 0) {
        prop.rent = Number(body.rent);
      }
      if (typeof body.amenitiesText === 'string' && body.amenitiesText.trim()) {
        prop.amenitiesText = body.amenitiesText.trim();
      }
      prop.summaryLine = `${prop.type} · ${prop.area} · ${prop.occupancy}`;
      prop.detailSubtitle = `${prop.area}, Pune · ${prop.occupancy}`;
      saveDatabase(db);
      res.json({ success: true, listing: prop });
    }
  );

  app.post(
    '/api/owner/enquiries/:id/reply',
    authenticate,
    requireRole('owner'),
    (req: AuthenticatedRequest, res) => {
      const enq = db.enquiries.find((e) => e.id === req.params.id);
      if (!enq) {
        return sendApiError(res, 404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
      }
      const reply = typeof req.body?.reply === 'string' ? req.body.reply.trim() : '';
      if (!reply) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Reply message cannot be empty.');
      }
      enq.status = 'Replied';
      enq.ownerReply = reply;

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        recipientId: enq.studentId,
        type: 'listing',
        title: `Owner replied on ${enq.listingTitle}`,
        body: reply.slice(0, 120),
        read: false,
        createdAt: formatClock12h(),
      });
      saveDatabase(db);
      emitToUser(enq.studentId, 'notification:new', { unreadCount: 1 });
      res.json({ success: true, enquiry: enq });
    }
  );

  // ---------- NOTIFICATIONS (FR-08) ----------
  app.get('/api/notifications', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const list = db.notifications.filter((n) => n.recipientId === user.id);
    res.json({ success: true, notifications: list });
  });

  app.post('/api/notifications/read-all', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    db.notifications.forEach((n) => {
      if (n.recipientId === user.id) n.read = true;
    });
    saveDatabase(db);
    res.json({ success: true });
  });

  // ---------- ADMIN CONSOLE & IMMUTABLE AUDIT LOGS (FR-08) ----------
  app.get(
    '/api/admin/overview',
    authenticate,
    requireRole('admin'),
    (req: AuthenticatedRequest, res) => {
      const search =
        typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      const documentQueue = db.verificationCases.filter(
        (d) => d.docType === 'admission' && d.status === 'pending'
      );
      const pendingListings = db.properties.filter((p) => p.approvalStatus === 'pending');
      const allListings = db.properties;
      const suspendedUsers = db.users
        .filter((u) => u.accountStatus !== 'active' || u.id === 'usr-8921')
        .map((u) => {
          const distinctReporters = new Set(
            db.reports
              .filter(
                (r) => r.targetId === u.id && Date.now() - r.createdAtMs <= SEVEN_DAYS_MS
              )
              .map((r) => r.reporterId)
          ).size;
          return {
            id: u.id,
            accountCode: u.displayName,
            reportRatio: `${Math.max(distinctReporters, u.id === 'usr-8921' ? 3 : 0)} / 3 reports`,
            note:
              u.accountStatus === 'suspended'
                ? 'Sessions invalidated automatically. Pending moderator review.'
                : `Account ${u.accountStatus} by moderator.`,
            status: u.accountStatus,
          };
        });

      const users = db.users
        .filter((u) =>
          search
            ? u.displayName.toLowerCase().includes(search) ||
              u.mobile.includes(search) ||
              u.role.includes(search)
            : true
        )
        .map((u) => ({
          id: u.id,
          displayName: u.displayName,
          mobileMasked: maskMobile(u.mobile),
          role: u.role,
          trustLevel: u.trustLevel,
          accountStatus: u.accountStatus,
        }));

      res.json({
        success: true,
        documentQueue,
        pendingListings,
        allListings,
        suspendedUsers,
        reports: db.reports,
        auditLogs: db.adminAuditLogs,
        users,
      });
    }
  );

  // Viewing private verification file metadata logs an immutable audit event (FR-08)
  app.get(
    '/api/admin/documents/:id/access',
    authenticate,
    requireRole('admin'),
    (req: AuthenticatedRequest, res) => {
      const doc = db.verificationCases.find((d) => d.id === req.params.id);
      if (!doc) {
        return sendApiError(res, 404, 'DOCUMENT_NOT_FOUND', 'Verification record not found.');
      }
      db.adminAuditLogs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        adminId: req.user!.displayName.replace('Moderator ', ''),
        action: 'ACCESS_PRIVATE_DOC',
        target: `${doc.originalLabel} (${doc.userId})`,
        reason: 'Moderator verification inspection',
        time: formatTimeNow(),
        timestampIso: new Date().toISOString(),
      });
      saveDatabase(db);
      res.json({
        success: true,
        document: {
          id: doc.id,
          studentName: doc.studentName,
          fileName: doc.originalLabel,
          mimeType: doc.mimeType,
          sizeBytes: doc.sizeBytes,
          duplicateIdFlag: doc.duplicateIdFlag,
          createdAt: doc.createdAt,
        },
        auditLogs: db.adminAuditLogs,
      });
    }
  );

  app.post(
    '/api/admin/documents/:id/decision',
    authenticate,
    requireRole('admin'),
    (req: AuthenticatedRequest, res) => {
      const doc = db.verificationCases.find((d) => d.id === req.params.id);
      if (!doc) {
        return sendApiError(res, 404, 'DOCUMENT_NOT_FOUND', 'Verification record not found.');
      }
      const decision = req.body?.decision === 'approve' ? 'approved' : req.body?.decision === 'reject' ? 'rejected' : null;
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (!decision) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Decision must be approve or reject.');
      }
      if (decision === 'rejected' && !reason) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Rejection reason is required.');
      }

      doc.status = decision;
      doc.rejectionReason = decision === 'rejected' ? reason : undefined;
      doc.reviewedBy = req.user!.id;
      doc.reviewedAt = new Date().toISOString();

      const student = findUserById(db, doc.userId);
      if (student && decision === 'approved' && student.trustLevel === 'L1') {
        student.trustLevel = 'L2';
        student.l2ApprovedDate = '03 Dec 2026';
        const prof = db.studentProfiles.find((p) => p.userId === student.id);
        if (prof) prof.verificationLevel = 'L2';
      }

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        recipientId: doc.userId,
        type: 'verification',
        title:
          decision === 'approved'
            ? 'Level 2 admission document approved'
            : 'Admission document rejected',
        body:
          decision === 'approved'
            ? 'Your Level 2 trust tier is now active.'
            : `Reason: ${reason}`,
        read: false,
        createdAt: formatClock12h(),
      });

      const adminTag = req.user!.displayName.replace('Moderator ', '');
      db.adminAuditLogs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        adminId: adminTag,
        action: decision === 'approved' ? 'APPROVE_L2_DOC' : 'REJECT_L2_DOC',
        target: doc.studentName,
        reason: decision === 'approved' ? 'Admission proof verified' : reason,
        time: formatTimeNow(),
        timestampIso: new Date().toISOString(),
      });

      saveDatabase(db);
      emitToUser(doc.userId, 'notification:new', { unreadCount: 1 });
      res.json({ success: true, auditLogs: db.adminAuditLogs });
    }
  );

  app.post(
    '/api/admin/listings/:id/decision',
    authenticate,
    requireRole('admin'),
    (req: AuthenticatedRequest, res) => {
      const prop = db.properties.find((p) => p.id === req.params.id);
      if (!prop) {
        return sendApiError(res, 404, 'LISTING_NOT_FOUND', 'Listing not found.');
      }
      const decision =
        req.body?.decision === 'approve'
          ? 'approved'
          : req.body?.decision === 'reject'
            ? 'rejected'
            : null;
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (!decision) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Decision must be approve or reject.');
      }
      if (decision === 'rejected' && !reason) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Rejection reason is required.');
      }

      prop.approvalStatus = decision;
      prop.rejectionReason = decision === 'rejected' ? reason : undefined;

      const adminTag = req.user!.displayName.replace('Moderator ', '');
      db.adminAuditLogs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        adminId: adminTag,
        action: decision === 'approved' ? 'APPROVE_LISTING' : 'REJECT_LISTING',
        target: prop.title,
        reason: decision === 'approved' ? 'Property details & owner check passed' : reason,
        time: formatTimeNow(),
        timestampIso: new Date().toISOString(),
      });

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        recipientId: prop.ownerId,
        type: 'listing',
        title:
          decision === 'approved'
            ? `${prop.title} is now live`
            : `${prop.title} requires changes`,
        body: decision === 'approved' ? 'Approved by Campus Connect moderator.' : `Reason: ${reason}`,
        read: false,
        createdAt: formatClock12h(),
      });

      saveDatabase(db);
      emitToUser(prop.ownerId, 'notification:new', { unreadCount: 1 });
      res.json({ success: true, listing: prop, auditLogs: db.adminAuditLogs });
    }
  );

  app.post(
    '/api/admin/users/:id/decision',
    authenticate,
    requireRole('admin'),
    (req: AuthenticatedRequest, res) => {
      const target = findUserById(db, req.params.id);
      if (!target) {
        return sendApiError(res, 404, 'USER_NOT_FOUND', 'User not found.');
      }
      const decision = req.body?.decision;
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (!['restore', 'suspend', 'ban'].includes(decision) || !reason) {
        return sendApiError(
          res,
          400,
          'VALIDATION_ERROR',
          'Decision (restore, suspend, ban) and audit reason are required.'
        );
      }

      if (decision === 'restore') {
        target.accountStatus = 'active';
      } else if (decision === 'suspend') {
        target.accountStatus = 'suspended';
        target.sessionVersion += 1;
        disconnectUserSockets(target.id, reason);
      } else {
        target.accountStatus = 'banned';
        target.sessionVersion += 1;
        disconnectUserSockets(target.id, reason);
      }

      db.reports.forEach((r) => {
        if (r.targetId === target.id) {
          r.status = decision === 'restore' ? 'Resolved' : 'Auto-Suspended';
        }
      });

      const adminTag = req.user!.displayName.replace('Moderator ', '');
      db.adminAuditLogs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        adminId: adminTag,
        action:
          decision === 'restore'
            ? 'RESTORE_ACCOUNT'
            : decision === 'suspend'
              ? 'SUSPEND_ACCOUNT'
              : 'BAN_ACCOUNT',
        target: target.displayName,
        reason,
        time: formatTimeNow(),
        timestampIso: new Date().toISOString(),
      });

      saveDatabase(db);
      res.json({ success: true, user: target, auditLogs: db.adminAuditLogs });
    }
  );

  // Unknown /api routes return standard JSON 404
  app.use('/api', (_req, res) => {
    sendApiError(res, 404, 'NOT_FOUND', 'API endpoint not found.');
  });

  // Mount Vite dev middleware or serve static build in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Campus Connect listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
