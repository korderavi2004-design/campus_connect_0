import { useState } from 'react';
import type {
  AdminDocQueueItem,
  AuditEvent,
  AutoSuspendedAccount,
  HousingListing,
  SafetyReport,
} from '../types';

export interface AdminUserSummary {
  id: string;
  displayName: string;
  mobileMasked: string;
  role: string;
  trustLevel: string;
  accountStatus: 'active' | 'suspended' | 'banned';
}

interface AdminConsoleViewProps {
  tab: 'queue' | 'listings' | 'moderation';
  docQueue: AdminDocQueueItem[];
  allListings: HousingListing[];
  suspendedAccounts: AutoSuspendedAccount[];
  reports: SafetyReport[];
  auditLogs: AuditEvent[];
  users: AdminUserSummary[];
  onApproveDoc: (docId: string) => Promise<void>;
  onOpenRejectDoc: (doc: AdminDocQueueItem) => void;
  onInspectDoc: (docId: string) => Promise<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    duplicateIdFlag: boolean;
  }>;
  onApproveListing: (listingId: string) => Promise<void>;
  onOpenRejectListing: (listing: HousingListing) => void;
  onAccountDecision: (
    userId: string,
    decision: 'restore' | 'suspend' | 'ban',
    reason: string
  ) => Promise<void>;
  onSearchUsers: (query: string) => Promise<void>;
}

export function AdminConsoleView({
  tab,
  docQueue,
  allListings,
  suspendedAccounts,
  reports,
  auditLogs,
  users,
  onApproveDoc,
  onOpenRejectDoc,
  onInspectDoc,
  onApproveListing,
  onOpenRejectListing,
  onAccountDecision,
  onSearchUsers,
}: AdminConsoleViewProps) {
  const [inspectedDocInfo, setInspectedDocInfo] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleInspect(docId: string) {
    const info = await onInspectDoc(docId);
    setInspectedDocInfo(
      `Audited file access: ${info.fileName} (${info.mimeType}, ${Math.round(info.sizeBytes / 1024)} KB) · Duplicate ID flag: ${info.duplicateIdFlag ? 'YES' : 'None'}`
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-xs">
        <h1 className="font-display text-display-lg text-light-on-surface text-balance">
          Verification &amp; safety moderation
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
          Every approve, reject, suspend, or file-access decision records an immutable audit event with admin ID, reason, and timestamp.
        </p>
      </section>

      {inspectedDocInfo && (
        <div className="p-gutter-md rounded-md bg-light-secondary-container text-light-on-secondary-container font-body text-body-sm flex items-center justify-between gap-gutter-md">
          <span>{inspectedDocInfo}</span>
          <button
            type="button"
            onClick={() => setInspectedDocInfo(null)}
            className="font-label text-label-sm underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {tab === 'queue' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Document Review Queue */}
          <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Admission document queue
              </h2>
              <span className="font-label text-label-md text-light-primary tabular-nums">
                {docQueue.length} pending
              </span>
            </div>

            {docQueue.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant py-4">
                All submitted admission documents have been reviewed.
              </p>
            ) : (
              docQueue.map((item) => (
                <article
                  key={item.id}
                  className="p-gutter-lg rounded-md bg-light-surface-container-low flex flex-col gap-gutter-md"
                >
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div>
                      <h3 className="font-title text-title-md text-light-on-surface">
                        {item.studentName}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {item.idCheckNote}
                      </p>
                    </div>
                    <span className="font-label text-label-sm px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container whitespace-nowrap">
                      Pending L2
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={async () => {
                        setBusyId(item.id);
                        try {
                          await onApproveDoc(item.id);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md whitespace-nowrap hover:bg-light-primary-container cursor-pointer disabled:opacity-50"
                    >
                      Approve L2
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRejectDoc(item)}
                      className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-error border border-light-outline-variant font-label text-label-md whitespace-nowrap hover:bg-light-error-container cursor-pointer"
                    >
                      Reject with reason
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInspect(item.id)}
                      className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md whitespace-nowrap hover:bg-light-surface-container cursor-pointer"
                    >
                      View private file
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Auto-Suspended & Audit Log */}
          <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Auto-suspended accounts
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Triggered when 3 distinct reporters file within 7 days.
              </p>

              {suspendedAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className={`p-gutter-md rounded-md flex flex-col gap-gutter-sm ${
                    acc.status === 'Suspended'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-light-surface-container-low text-light-on-surface'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-title text-title-md">{acc.accountCode}</span>
                    <span className="font-mono text-mono-md tabular-nums">
                      {acc.reportRatio}
                    </span>
                  </div>
                  <p className="font-body text-body-sm">{acc.note}</p>
                  {acc.status === 'Suspended' && (
                    <div className="flex items-center gap-gutter-sm pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onAccountDecision(
                            acc.id,
                            'restore',
                            'Verified false-positive report cluster on appeal'
                          )
                        }
                        className="px-3 py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm cursor-pointer"
                      >
                        Restore account
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAccountDecision(
                            acc.id,
                            'ban',
                            'Confirmed advance-fee solicitation pattern'
                          )
                        }
                        className="px-3 py-1 rounded-full bg-light-error text-light-on-error font-label text-label-sm cursor-pointer"
                      >
                        Confirm ban
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Recent audit events
              </h2>
              <div className="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-surface-variant max-h-60 overflow-y-auto">
                {auditLogs.map((ev) => (
                  <p key={ev.id}>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {ev.time}
                    </span>{' '}
                    · {ev.summary}
                  </p>
                ))}
              </div>
            </div>
          </aside>
        </section>
      )}

      {tab === 'listings' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Owner &amp; property listing verification
            </h2>
            <span className="font-label text-label-md text-light-primary tabular-nums">
              {allListings.filter((l) => l.approvalStatus === 'pending').length} pending review
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {allListings.map((prop) => (
              <article
                key={prop.id}
                className="p-gutter-lg rounded-md bg-light-surface-container-low flex flex-wrap items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <h3 className="font-title text-title-md text-light-on-surface">
                      {prop.title}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                        prop.approvalStatus === 'approved'
                          ? 'bg-success-container text-on-success-container'
                          : prop.approvalStatus === 'rejected'
                            ? 'bg-light-error-container text-light-on-error-container'
                            : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {prop.approvalStatus === 'approved'
                        ? 'Approved'
                        : prop.approvalStatus === 'rejected'
                          ? 'Rejected'
                          : 'Pending review'}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {prop.type} · {prop.area} · Owner: {prop.ownerName} (
                    {prop.ownerVerified ? 'Owner Verified' : 'Owner Review Pending'}) · ₹
                    {prop.rent.toLocaleString('en-IN')}/mo
                  </p>
                </div>

                <div className="flex items-center gap-gutter-sm">
                  {prop.approvalStatus !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onApproveListing(prop.id)}
                      className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
                    >
                      Approve listing
                    </button>
                  )}
                  {prop.approvalStatus !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => onOpenRejectListing(prop)}
                      className="px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-error border border-light-outline-variant font-label text-label-md cursor-pointer"
                    >
                      Reject with reason
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 'moderation' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Safety reports ({reports.length})
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-gutter-md rounded-md bg-light-surface-container-low flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-light-on-surface">
                      {rep.targetName} · {rep.targetType}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                      {rep.status}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface">
                    Category: {rep.reason}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {rep.details || 'No additional notes'} · Reported at {rep.createdAt}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              User directory search
            </h2>
            <div className="flex items-center gap-gutter-sm">
              <input
                type="search"
                value={userQuery}
                onChange={(e) => {
                  setUserQuery(e.target.value);
                  onSearchUsers(e.target.value);
                }}
                placeholder="Search by name, mobile, or role..."
                className="flex-1 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs max-h-96 overflow-y-auto">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="p-gutter-sm rounded-md bg-light-surface-container-low flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-title text-body-md font-semibold text-light-on-surface truncate">
                      {u.displayName}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {u.role} · {u.trustLevel} · {u.mobileMasked}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                      u.accountStatus === 'active'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {u.accountStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
