import { useState, type FormEvent } from 'react';
import type { PropertyType } from '../types';

interface ReportModalProps {
  targetName: string;
  targetType: 'Student' | 'Listing';
  onClose: () => void;
  onSubmit: (category: string, details: string) => Promise<void>;
}

export function ReportModal({
  targetName,
  targetType,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const [category, setCategory] = useState(
    targetType === 'Student' ? 'Soliciting advance money' : 'Misleading listing details'
  );
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(category, details);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-gutter-lg"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex items-start justify-between gap-gutter-md">
          <div>
            <h2 id="report-modal-title" className="font-headline text-headline-md text-light-on-surface">
              Report {targetType.toLowerCase()}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {targetName} · 3 distinct reporters in 7 days triggers automatic review suspension.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="report-category" className="font-label text-label-md text-light-on-surface">
            Reason category
          </label>
          <select
            id="report-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface"
          >
            {targetType === 'Student' ? (
              <>
                <option>Soliciting advance money</option>
                <option>Harassment or abusive messages</option>
                <option>Impersonation or fake profile</option>
                <option>Broker posing as student</option>
              </>
            ) : (
              <>
                <option>Misleading listing details</option>
                <option>Broker / hidden fees</option>
                <option>Safety or hygiene issue</option>
                <option>Duplicate or unavailable property</option>
              </>
            )}
          </select>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="report-details" className="font-label text-label-md text-light-on-surface">
            Optional explanation
          </label>
          <textarea
            id="report-details"
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share specific details for the moderation team..."
            className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface"
          />
        </div>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-full bg-light-error text-light-on-error font-label text-label-md cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit report'}
          </button>
        </div>
      </form>
    </div>
  );
}

interface RejectReasonModalProps {
  title: string;
  subject: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export function RejectReasonModal({
  title,
  subject,
  onClose,
  onConfirm,
}: RejectReasonModalProps) {
  const [reason, setReason] = useState('Document image is cropped or institution stamp is illegible.');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-modal-title"
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-gutter-lg"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div>
          <h2 id="reject-modal-title" className="font-headline text-headline-md text-light-on-surface">
            {title}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {subject} · Recorded in the immutable audit log.
          </p>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="reject-reason-input" className="font-label text-label-md text-light-on-surface">
            Rejection reason
          </label>
          <textarea
            id="reject-reason-input"
            rows={3}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface"
          />
        </div>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !reason.trim()}
            className="px-5 py-2 rounded-full bg-light-error text-light-on-error font-label text-label-md cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Recording...' : 'Confirm rejection'}
          </button>
        </div>
      </form>
    </div>
  );
}

interface ListingFormModalProps {
  initial?: {
    id: string;
    title: string;
    type: PropertyType;
    area: string;
    rent: number;
    deposit: number;
    occupancy: string;
    houseRules: string;
    amenitiesText: string;
  };
  onClose: () => void;
  onSubmit: (data: {
    id?: string;
    title: string;
    type: PropertyType;
    area: string;
    rent: number;
    deposit: number;
    occupancy: string;
    houseRules: string;
    amenitiesText: string;
  }) => Promise<void>;
}

export function ListingFormModal({ initial, onClose, onSubmit }: ListingFormModalProps) {
  const [title, setTitle] = useState(initial?.title || '');
  const [type, setType] = useState<PropertyType>(initial?.type || 'Flat');
  const [area, setArea] = useState(initial?.area || 'Kothrud');
  const [rent, setRent] = useState(String(initial?.rent || 9500));
  const [deposit, setDeposit] = useState(String(initial?.deposit || 18000));
  const [occupancy, setOccupancy] = useState(initial?.occupancy || 'Double');
  const [houseRules, setHouseRules] = useState(initial?.houseRules || 'No smoking');
  const [amenitiesText, setAmenitiesText] = useState(
    initial?.amenitiesText || '100 Mbps Wi-Fi, RO drinking water, study desks, and two-wheeler parking.'
  );
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        id: initial?.id,
        title,
        type,
        area,
        rent: Number(rent) || 9500,
        deposit: Number(deposit) || 18000,
        occupancy,
        houseRules,
        amenitiesText,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="listing-modal-title"
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-gutter-lg overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 id="listing-modal-title" className="font-headline text-headline-md text-light-on-surface">
              {initial ? 'Edit property draft' : 'Submit new listing'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              New and updated listings require admin approval before becoming visible to students.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-light-on-surface-variant cursor-pointer">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="prop-title" className="font-label text-label-md text-light-on-surface">
            Property name
          </label>
          <input
            id="prop-title"
            type="text"
            required
            placeholder="e.g., Gokhale Nagar 2BHK Flat"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
          />
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="prop-type" className="font-label text-label-md text-light-on-surface">
              Property type
            </label>
            <select
              id="prop-type"
              value={type}
              onChange={(e) => setType(e.target.value as PropertyType)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
            >
              <option value="Flat">Flat</option>
              <option value="PG">PG</option>
              <option value="Hostel">Hostel</option>
            </select>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="prop-area" className="font-label text-label-md text-light-on-surface">
              Area in Pune
            </label>
            <input
              id="prop-area"
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="prop-rent" className="font-label text-label-md text-light-on-surface">
              Monthly rent (₹)
            </label>
            <input
              id="prop-rent"
              type="number"
              required
              min={1000}
              value={rent}
              onChange={(e) => setRent(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="prop-deposit" className="font-label text-label-md text-light-on-surface">
              Security deposit (₹)
            </label>
            <input
              id="prop-deposit"
              type="number"
              required
              min={0}
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="prop-occ" className="font-label text-label-md text-light-on-surface">
              Occupancy
            </label>
            <input
              id="prop-occ"
              type="text"
              value={occupancy}
              onChange={(e) => setOccupancy(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="prop-rules" className="font-label text-label-md text-light-on-surface">
              House rules
            </label>
            <input
              id="prop-rules"
              type="text"
              value={houseRules}
              onChange={(e) => setHouseRules(e.target.value)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="prop-amenities" className="font-label text-label-md text-light-on-surface">
            Amenities &amp; details
          </label>
          <textarea
            id="prop-amenities"
            rows={2}
            value={amenitiesText}
            onChange={(e) => setAmenitiesText(e.target.value)}
            className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
          />
        </div>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Saving...' : initial ? 'Save changes' : 'Submit for approval'}
          </button>
        </div>
      </form>
    </div>
  );
}
