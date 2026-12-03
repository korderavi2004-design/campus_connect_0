import { useState, type FormEvent } from 'react';
import { SafeImage } from '../components/SafeImage';
import type { HousingListing, TrustLevel } from '../types';

export interface ListingReviewItem {
  id: string;
  reviewerName: string;
  rating: number;
  text: string;
  createdAt: string;
}

interface HousingDetailViewProps {
  listing: HousingListing;
  reviews: ListingReviewItem[];
  trustLevel: TrustLevel;
  onBack: () => void;
  onSendEnquiry: (listingId: string, moveInDate: string, message: string) => Promise<void>;
  onAddReview: (listingId: string, rating: number, text: string) => Promise<void>;
  onOpenReportModal: (listing: HousingListing) => void;
}

export function HousingDetailView({
  listing,
  reviews,
  trustLevel,
  onBack,
  onSendEnquiry,
  onAddReview,
  onOpenReportModal,
}: HousingDetailViewProps) {
  const [moveInDate, setMoveInDate] = useState('2026-12-15');
  const [message, setMessage] = useState(
    "Hi, I'm an incoming MCA student at MIT-WPU (L2 verified). Looking to visit this weekend with a potential roommate."
  );
  const [submitting, setSubmitting] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  async function handleEnquirySubmit(e: FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      await onSendEnquiry(listing.id, moveInDate, message);
      setEnquirySent(true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      await onAddReview(listing.id, reviewRating, reviewText.trim());
      setReviewText('');
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Contextual Detail Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-lg">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-md whitespace-nowrap hover:bg-light-surface-container cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to housing</span>
            </button>
            <span className="font-headline text-title-lg text-light-on-surface truncate">
              {listing.title}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenReportModal(listing)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md whitespace-nowrap hover:text-light-error cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              flag
            </span>
            <span>Report listing</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Gallery & Details (7 cols) */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-xl">
          <SafeImage
            src={listing.image}
            alt={listing.imageAlt}
            fallbackLabel={listing.title}
            variant="property"
            className="w-full h-80 object-cover rounded-lg border border-light-outline-variant"
          />

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center gap-gutter-sm">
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

              {listing.ownerVerified ? (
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
                  <span>Owner Verified ({listing.ownerName})</span>
                </span>
              ) : (
                <span
                  role="status"
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                    pending
                  </span>
                  <span>Owner Review Pending ({listing.ownerName})</span>
                </span>
              )}
            </div>

            <div>
              <h1 className="font-display text-display-lg-mobile text-light-on-surface">
                {listing.title}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {listing.detailSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Monthly rent
                </p>
                <p className="font-mono text-mono-md text-light-primary tabular-nums">
                  ₹{listing.rent.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Security deposit
                </p>
                <p className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ₹{listing.deposit.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Occupancy
                </p>
                <p className="font-body text-body-md text-light-on-surface">
                  {listing.occupancy}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  House rules
                </p>
                <p className="font-body text-body-md text-light-on-surface">
                  {listing.houseRules}
                </p>
              </div>
            </div>

            <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                Amenities &amp; verified review
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {listing.amenitiesText}
              </p>
            </div>

            {/* Verified Student Reviews */}
            <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-md">
              <h3 className="font-title text-title-md text-light-on-surface">
                Student reviews ({reviews.length})
              </h3>
              {reviews.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No student reviews yet.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-gutter-md rounded-md bg-light-surface-container-low flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-light-on-surface">
                          {rev.reviewerName}
                        </span>
                        <span className="font-mono text-label-sm text-light-secondary tabular-nums">
                          {rev.rating} / 5 · {rev.createdAt}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {rev.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {trustLevel !== 'L1' && (
                <form onSubmit={handleReviewSubmit} className="flex flex-col gap-gutter-sm pt-2">
                  <div className="flex items-center gap-gutter-sm">
                    <label htmlFor="review-rating" className="font-label text-label-sm text-light-on-surface">
                      Leave a review:
                    </label>
                    <select
                      id="review-rating"
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="rounded-md border border-light-outline-variant bg-light-surface px-2 py-1 font-mono text-label-sm"
                    >
                      <option value={5}>5 / 5</option>
                      <option value={4}>4 / 5</option>
                      <option value={3}>3 / 5</option>
                      <option value={2}>2 / 5</option>
                      <option value={1}>1 / 5</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    <input
                      type="text"
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Share your visit impression..."
                      className="flex-1 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview || !reviewText.trim()}
                      className="px-4 py-2 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container cursor-pointer disabled:opacity-50"
                    >
                      Post
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Right Enquiry Form (5 cols) */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Send enquiry to owner
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Owner receives an in-app notification and replies via Campus Connect chat.
            </p>
          </div>

          {enquirySent ? (
            <div className="p-gutter-lg rounded-md bg-success-container text-on-success-container flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs font-label text-label-lg">
                <span className="material-symbols-outlined material-symbols-filled" aria-hidden="true">
                  check_circle
                </span>
                <span>Enquiry sent to {listing.ownerName}</span>
              </div>
              <p className="font-body text-body-sm">
                Your enquiry is now visible in the owner dashboard and your direct messages.
              </p>
              <button
                type="button"
                onClick={() => setEnquirySent(false)}
                className="self-start font-label text-label-md underline cursor-pointer"
              >
                Send another note
              </button>
            </div>
          ) : (
            <form onSubmit={handleEnquirySubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="move-in" className="font-label text-label-md text-light-on-surface">
                  Expected move-in date
                </label>
                <input
                  id="move-in"
                  type="date"
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="enquiry-note"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Message to {listing.ownerName}
                </label>
                <textarea
                  id="enquiry-note"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
              >
                <span>{submitting ? 'Sending enquiry...' : 'Send housing enquiry'}</span>
              </button>
            </form>
          )}
        </aside>
      </main>
    </div>
  );
}
