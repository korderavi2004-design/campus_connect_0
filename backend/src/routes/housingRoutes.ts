import crypto from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { requireRole, requireTrust, sendApiError, type AuthenticatedRequest } from '../middlewares/auth.js';
import { formatClock12h } from '../repositories/store.js';
import type { AppContext } from '../types/context.js';
import type { PropertyType } from '../types/index.js';

export function createHousingRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save, emitToUser } = ctx;

  router.get('/listings', authenticate, (req: AuthenticatedRequest, res) => {
    const city = typeof req.query.city === 'string' ? req.query.city.trim().toLowerCase() : '';
    const area = typeof req.query.area === 'string' ? req.query.area.trim().toLowerCase() : '';
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const minRent = req.query.minRent !== undefined ? Number(req.query.minRent) : null;
    const maxRent = req.query.maxRent !== undefined ? Number(req.query.maxRent) : null;
    const wifiAndMeals = req.query.wifiAndMeals === 'true';
    const pgOrSharedFlat = req.query.pgOrSharedFlat === 'true';
    const kothrudArea = req.query.kothrudArea === 'true';

    const approved = db.properties.filter((p) => {
      if (p.approvalStatus !== 'approved') return false;
      if (city && !p.city.toLowerCase().includes(city)) return false;
      if (area && !p.area.toLowerCase().includes(area)) return false;
      if (type && p.type !== type) return false;
      if (minRent !== null && Number.isFinite(minRent) && p.rent < minRent) return false;
      if (maxRent !== null && Number.isFinite(maxRent) && p.rent > maxRent) return false;
      if (wifiAndMeals && !p.hasWifiAndMeals) return false;
      if (pgOrSharedFlat && !p.isPgOrSharedFlat) return false;
      if (kothrudArea && !p.isKothrudArea) return false;
      return true;
    });

    res.json({ success: true, listings: approved });
  });

  router.get('/listings/:id', authenticate, (req: AuthenticatedRequest, res) => {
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

  router.post('/listings/:id/enquiries', authenticate, (req: AuthenticatedRequest, res) => {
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
      studentTrust:
        user.trustLevel === 'L3'
          ? 'L3 Verified'
          : user.trustLevel === 'L2'
            ? 'L2 Approved'
            : 'L1 Basic',
      moveInDate,
      message: message.slice(0, 800),
      createdAt: `Today, ${formatClock12h()}`,
      status: 'New' as const,
    };
    db.enquiries.unshift(enquiry);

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

    save();
    emitToUser(prop.ownerId, 'notification:new', { unreadCount: 1 });
    res.status(201).json({ success: true, enquiry });
  });

  router.post(
    '/listings/:id/reviews',
    authenticate,
    requireTrust('L2'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const prop = db.properties.find(
        (p) => p.id === req.params.id && p.approvalStatus === 'approved'
      );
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
      save();
      res.status(201).json({ success: true, review });
    }
  );

  router.get(
    '/owner/dashboard',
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

  router.post(
    '/owner/listings',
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
          ? db.properties[1]?.image || ''
          : type === 'Hostel'
            ? db.properties[2]?.image || ''
            : db.properties[0]?.image || '';

      const approvalStatus = body.approvalStatus === 'draft' ? ('draft' as const) : ('pending' as const);

      const newProp = {
        id: `prop-${crypto.randomUUID().slice(0, 8)}`,
        ownerId: owner.id,
        ownerName: owner.displayName,
        ownerVerified: Boolean(owner.ownerVerified),
        title,
        type,
        area,
        city: typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Pune',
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
        approvalStatus,
        image: defaultImg,
        imageAlt: `${title} in ${area}`,
        createdAt: new Date().toISOString(),
      };
      db.properties.unshift(newProp);
      save();
      res.status(201).json({ success: true, listing: newProp });
    }
  );

  router.put(
    '/owner/listings/:id',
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
      if (body.type === 'Flat' || body.type === 'PG' || body.type === 'Hostel') prop.type = body.type;
      if (typeof body.area === 'string' && body.area.trim()) prop.area = body.area.trim();
      if (typeof body.city === 'string' && body.city.trim()) prop.city = body.city.trim();
      if (Number.isFinite(Number(body.rent)) && Number(body.rent) > 0) {
        prop.rent = Number(body.rent);
      }
      if (Number.isFinite(Number(body.deposit)) && Number(body.deposit) >= 0) {
        prop.deposit = Number(body.deposit);
      }
      if (typeof body.occupancy === 'string' && body.occupancy.trim()) {
        prop.occupancy = body.occupancy.trim();
      }
      if (typeof body.houseRules === 'string' && body.houseRules.trim()) {
        prop.houseRules = body.houseRules.trim();
      }
      if (typeof body.amenitiesText === 'string' && body.amenitiesText.trim()) {
        prop.amenitiesText = body.amenitiesText.trim();
      }
      if (body.approvalStatus === 'draft' || body.approvalStatus === 'pending') {
        prop.approvalStatus = body.approvalStatus;
      }
      prop.hasWifiAndMeals = prop.type !== 'Flat';
      prop.isPgOrSharedFlat = prop.type !== 'Hostel';
      prop.isKothrudArea = /kothrud|karve|vanaz|paud/i.test(prop.area);
      prop.summaryLine = `${prop.type} · ${prop.area} · ${prop.occupancy}`;
      prop.detailSubtitle = `${prop.area}, ${prop.city} · ${prop.occupancy}`;
      save();
      res.json({ success: true, listing: prop });
    }
  );

  router.post(
    '/owner/enquiries/:id/reply',
    authenticate,
    requireRole('owner'),
    (req: AuthenticatedRequest, res) => {
      const owner = req.user!;
      const enq = db.enquiries.find((e) => e.id === req.params.id);
      if (!enq) {
        return sendApiError(res, 404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
      }
      const prop = db.properties.find((p) => p.id === enq.listingId);
      if (!prop || prop.ownerId !== owner.id) {
        return sendApiError(
          res,
          403,
          'FORBIDDEN',
          'You do not have permission to reply to this enquiry.'
        );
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
      save();
      emitToUser(enq.studentId, 'notification:new', { unreadCount: 1 });
      res.json({ success: true, enquiry: enq });
    }
  );

  return router;
}
