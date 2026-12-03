import { useState } from 'react';
import type { HousingEnquiry, HousingListing } from '../types';

interface OwnerDashboardViewProps {
  tab: 'listings' | 'enquiries';
  listings: HousingListing[];
  enquiries: HousingEnquiry[];
  onSetTab: (tab: 'listings' | 'enquiries') => void;
  onOpenNewListing: () => void;
  onOpenEditListing: (listing: HousingListing) => void;
  onReplyEnquiry: (enquiryId: string, reply: string) => Promise<void>;
}

export function OwnerDashboardView({
  tab,
  listings,
  enquiries,
  onSetTab,
  onOpenNewListing,
  onOpenEditListing,
  onReplyEnquiry,
}: OwnerDashboardViewProps) {
  const [filterListingId, setFilterListingId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyBusyId, setReplyBusyId] = useState<string | null>(null);

  const approvedCount = listings.filter((l) => l.approvalStatus === 'approved').length;
  const pendingCount = listings.filter((l) => l.approvalStatus === 'pending').length;

  const visibleEnquiries = filterListingId
    ? enquiries.filter((e) => e.listingId === filterListingId)
    : enquiries;

  async function submitReply(enqId: string) {
    const text = (replyDrafts[enqId] || '').trim();
    if (!text) return;
    setReplyBusyId(enqId);
    try {
      await onReplyEnquiry(enqId, text);
      setReplyDrafts((prev) => ({ ...prev, [enqId]: '' }));
    } finally {
      setReplyBusyId(null);
    }
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-lg text-light-on-surface text-balance">
            Owner property dashboard
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
            Manage hostel, PG, and flat listings. Only admin-approved listings are visible to students.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewListing}
          className="inline-flex items-center gap-gutter-xs px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            add
          </span>
          <span>Submit new listing</span>
        </button>
      </section>

      {/* Summary Metrics */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Approved &amp; live
          </span>
          <span className="font-mono text-mono-lg text-success tabular-nums">
            {approvedCount}
          </span>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Pending admin review
          </span>
          <span className="font-mono text-mono-lg text-warning tabular-nums">
            {pendingCount}
          </span>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Student enquiries
          </span>
          <span className="font-mono text-mono-lg text-light-primary tabular-nums">
            {enquiries.length}
          </span>
        </article>
      </section>

      {tab === 'listings' ? (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden">
          <div className="px-gutter-xl py-gutter-lg border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Your properties
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-gutter-xl py-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Property
                  </th>
                  <th className="px-gutter-xl py-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Type &amp; Area
                  </th>
                  <th className="px-gutter-xl py-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Monthly Rent
                  </th>
                  <th className="px-gutter-xl py-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Status
                  </th>
                  <th className="px-gutter-xl py-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {listings.map((item) => {
                  const count = enquiries.filter((e) => e.listingId === item.id).length;
                  return (
                    <tr key={item.id}>
                      <td className="px-gutter-xl py-gutter-lg font-title text-title-md text-light-on-surface">
                        {item.title}
                      </td>
                      <td className="px-gutter-xl py-gutter-lg font-body text-body-md text-light-on-surface-variant">
                        {item.type} · {item.area}
                      </td>
                      <td className="px-gutter-xl py-gutter-lg font-mono text-mono-md text-light-on-surface tabular-nums">
                        ₹{item.rent.toLocaleString('en-IN')}
                      </td>
                      <td className="px-gutter-xl py-gutter-lg">
                        {item.approvalStatus === 'approved' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                            Approved
                          </span>
                        ) : item.approvalStatus === 'rejected' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                            Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                            Pending review
                          </span>
                        )}
                      </td>
                      <td className="px-gutter-xl py-gutter-lg text-right">
                        {item.approvalStatus === 'approved' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setFilterListingId(item.id);
                              onSetTab('enquiries');
                            }}
                            className="font-label text-label-md text-light-secondary hover:underline cursor-pointer"
                          >
                            View enquiries ({count})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenEditListing(item)}
                            className="font-label text-label-md text-light-on-surface-variant hover:underline cursor-pointer"
                          >
                            Edit draft
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-sm border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Student enquiries ({visibleEnquiries.length})
            </h2>
            {filterListingId && (
              <button
                type="button"
                onClick={() => setFilterListingId(null)}
                className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
              >
                Show all properties
              </button>
            )}
          </div>

          {visibleEnquiries.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant py-4">
              No student enquiries yet for this selection.
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {visibleEnquiries.map((enq) => (
                <article
                  key={enq.id}
                  className="p-gutter-lg rounded-md bg-light-surface-container-low flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <span className="font-title text-title-md text-light-on-surface">
                        {enq.studentName}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                        {enq.studentTrust}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {enq.listingTitle} · Move-in {enq.moveInDate}
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                      {enq.createdAt}
                    </span>
                  </div>

                  <p className="font-body text-body-md text-light-on-surface">
                    {enq.message}
                  </p>

                  {enq.ownerReply ? (
                    <div className="p-gutter-sm rounded-md bg-success-container text-on-success-container font-body text-body-sm">
                      Your reply: {enq.ownerReply}
                    </div>
                  ) : (
                    <div className="flex items-center gap-gutter-sm pt-1">
                      <input
                        type="text"
                        value={replyDrafts[enq.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                        }
                        placeholder="Write a reply to student..."
                        className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-1.5 font-body text-body-sm"
                      />
                      <button
                        type="button"
                        disabled={replyBusyId === enq.id || !(replyDrafts[enq.id] || '').trim()}
                        onClick={() => submitReply(enq.id)}
                        className="px-4 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer disabled:opacity-50"
                      >
                        {replyBusyId === enq.id ? 'Sending...' : 'Reply'}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
