import { useCallback, useEffect, useRef, useState } from 'react';
import { AppHeader, type NotificationItem } from './components/AppHeader';
import {
  ListingFormModal,
  RejectReasonModal,
  ReportModal,
} from './components/Modals';
import { ApiError, apiRequest, getAccessToken, setAccessToken } from './lib/api';
import type {
  AdminDocQueueItem,
  AuditEvent,
  AutoSuspendedAccount,
  HousingEnquiry,
  HousingListing,
  PropertyType,
  RoleMode,
  RouteId,
  SafetyReport,
  StudentProfile,
  TrustLevel,
  VerificationDocument,
} from './types';
import { AdminConsoleView, type AdminUserSummary } from './views/AdminConsoleView';
import { ChatSafetyView, type ApiChatThread } from './views/ChatSafetyView';
import {
  HousingDetailView,
  type ListingReviewItem,
} from './views/HousingDetailView';
import { HousingSearchView } from './views/HousingSearchView';
import { OwnerDashboardView } from './views/OwnerDashboardView';
import { ProfilePreferencesView } from './views/ProfilePreferencesView';
import {
  RoommateDiscoveryView,
  type ApiCandidate,
} from './views/RoommateDiscoveryView';
import { SignInView } from './views/SignInView';
import { VerificationCenterView } from './views/VerificationCenterView';

interface SessionUser {
  id: string;
  role: RoleMode;
  trustLevel: TrustLevel;
  displayName: string;
  initials: string;
  collegeEmail?: string;
  l2ApprovedDate?: string;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [route, setRoute] = useState<RouteId>('roommates');
  const [toast, setToast] = useState<string | null>(null);

  // Student state
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [candidates, setCandidates] = useState<ApiCandidate[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [trustGateMessage, setTrustGateMessage] = useState<string | null>(null);

  // Housing state
  const [listings, setListings] = useState<HousingListing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [selectedListingId, setSelectedListingId] = useState<string>('paud-road-2bhk');
  const [selectedListingDetail, setSelectedListingDetail] = useState<HousingListing | null>(null);
  const [selectedListingReviews, setSelectedListingReviews] = useState<ListingReviewItem[]>([]);

  // Chat state
  const [threads, setThreads] = useState<ApiChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>('thread-ananya');
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(2);

  // Verification state
  const [verificationDocs, setVerificationDocs] = useState<VerificationDocument[]>([]);
  const [phoneMasked, setPhoneMasked] = useState('+91 ••••••4812');

  // Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Owner state
  const [ownerTab, setOwnerTab] = useState<'listings' | 'enquiries'>('listings');
  const [ownerListings, setOwnerListings] = useState<HousingListing[]>([]);
  const [ownerEnquiries, setOwnerEnquiries] = useState<HousingEnquiry[]>([]);
  const [listingModalState, setListingModalState] = useState<
    { open: boolean; editing?: HousingListing }
  >({ open: false });

  // Admin state
  const [adminTab, setAdminTab] = useState<'queue' | 'listings' | 'moderation'>('queue');
  const [adminDocQueue, setAdminDocQueue] = useState<AdminDocQueueItem[]>([]);
  const [adminAllListings, setAdminAllListings] = useState<HousingListing[]>([]);
  const [adminSuspended, setAdminSuspended] = useState<AutoSuspendedAccount[]>([]);
  const [adminReports, setAdminReports] = useState<SafetyReport[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AuditEvent[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);

  // Modals
  const [reportTarget, setReportTarget] = useState<{
    targetId: string;
    targetName: string;
    targetType: 'Student' | 'Listing';
  } | null>(null);

  const [rejectModal, setRejectModal] = useState<{
    kind: 'doc' | 'listing';
    id: string;
    subject: string;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  function showToast(msg: string) {
    setToast(msg);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const loadStudentData = useCallback(async (activeUser: SessionUser) => {
    setMatchesLoading(true);
    setListingsLoading(true);
    try {
      const [profRes, listRes, convRes, verRes, notifRes] = await Promise.all([
        apiRequest<{ profile: StudentProfile; user: SessionUser }>('/api/profile'),
        apiRequest<{ listings: HousingListing[] }>('/api/listings'),
        apiRequest<{ threads: ApiChatThread[] }>('/api/conversations'),
        apiRequest<{
          phoneMasked: string;
          documents: VerificationDocument[];
        }>('/api/verification'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
      ]);

      if (profRes.profile) setProfile(profRes.profile);
      setListings(listRes.listings || []);
      setThreads(convRes.threads || []);
      if (convRes.threads.length > 0) {
        setActiveThreadId((prev) =>
          convRes.threads.some((t) => t.id === prev) ? prev : convRes.threads[0].id
        );
      }
      setPhoneMasked(verRes.phoneMasked);
      setVerificationDocs(verRes.documents || []);
      setNotifications(notifRes.notifications || []);

      if (activeUser.trustLevel === 'L1') {
        try {
          await apiRequest('/api/matches');
        } catch (err) {
          if (err instanceof ApiError && err.status === 403) {
            setTrustGateMessage(err.message);
            setCandidates([]);
          }
        }
      } else {
        const matchRes = await apiRequest<{ candidates: ApiCandidate[] }>('/api/matches');
        setTrustGateMessage(null);
        setCandidates(matchRes.candidates || []);
      }
    } finally {
      setMatchesLoading(false);
      setListingsLoading(false);
    }
  }, []);

  const loadOwnerData = useCallback(async () => {
    const [dashRes, notifRes] = await Promise.all([
      apiRequest<{ listings: HousingListing[]; enquiries: HousingEnquiry[] }>(
        '/api/owner/dashboard'
      ),
      apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
    ]);
    setOwnerListings(dashRes.listings || []);
    setOwnerEnquiries(dashRes.enquiries || []);
    setNotifications(notifRes.notifications || []);
  }, []);

  const loadAdminData = useCallback(async (query = '') => {
    const q = query ? `?q=${encodeURIComponent(query)}` : '';
    const res = await apiRequest<{
      documentQueue: Array<{
        id: string;
        studentName: string;
        courseLabel: string;
        originalLabel: string;
        duplicateIdFlag: boolean;
        status: 'pending' | 'approved' | 'rejected';
      }>;
      allListings: HousingListing[];
      suspendedUsers: Array<{
        id: string;
        accountCode: string;
        reportRatio: string;
        note: string;
        status: string;
      }>;
      reports: SafetyReport[];
      auditLogs: Array<{ id: string; time: string; adminId: string; action: string; target: string; reason: string }>;
      users: AdminUserSummary[];
    }>(`/api/admin/overview${q}`);

    setAdminDocQueue(
      res.documentQueue.map((d) => ({
        id: d.id,
        studentName: d.studentName,
        courseLabel: d.courseLabel,
        documentName: d.originalLabel,
        idCheckNote: `Uploaded: ${d.originalLabel} · Duplicate ID flag: ${
          d.duplicateIdFlag ? 'FLAGGED FOR REVIEW' : 'None'
        }`,
        status: d.status,
      }))
    );
    setAdminAllListings(res.allListings || []);
    setAdminSuspended(
      res.suspendedUsers.map((u) => ({
        id: u.id,
        accountCode: u.accountCode,
        reportRatio: u.reportRatio,
        note: u.note,
        status: u.status === 'active' ? 'Reinstated' : 'Suspended',
      }))
    );
    setAdminReports(res.reports || []);
    setAdminAuditLogs(
      res.auditLogs.map((a) => ({
        id: a.id,
        time: a.time,
        summary: `${a.adminId} ${a.action.toLowerCase().replace(/_/g, ' ')} ${a.target}${
          a.reason ? ` (${a.reason})` : ''
        }`,
      }))
    );
    setAdminUsers(res.users || []);
  }, []);

  const syncWorkspaceForUser = useCallback(
    async (loggedInUser: SessionUser) => {
      setUser(loggedInUser);
      if (loggedInUser.role === 'owner') {
        setRoute('owner');
        await loadOwnerData();
      } else if (loggedInUser.role === 'admin') {
        setRoute('admin');
        await loadAdminData();
      } else {
        setRoute('roommates');
        await loadStudentData(loggedInUser);
      }
    },
    [loadAdminData, loadOwnerData, loadStudentData]
  );

  // Initial session bootstrap
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiRequest<{ accessToken: string; user: SessionUser }>(
          '/api/auth/demo-login',
          {
            method: 'POST',
            body: JSON.stringify({ persona: 'student-l2' }),
          }
        );
        if (!mounted) return;
        setAccessToken(res.accessToken);
        await syncWorkspaceForUser(res.user);
      } catch {
        if (mounted) setRoute('signin');
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [syncWorkspaceForUser]);

  // Real-time WebSocket connection for chat & live notifications
  useEffect(() => {
    const token = getAccessToken();
    if (!user || !token || route === 'signin') {
      wsRef.current?.close();
      wsRef.current = null;
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
    const sock = new WebSocket(wsUrl);
    wsRef.current = sock;

    sock.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(String(evt.data)) as {
          event: string;
          payload: {
            conversationId?: string;
            message?: {
              id: string;
              senderId: string;
              text: string;
              timestamp: string;
              status?: string;
            };
            reason?: string;
          };
        };

        if (parsed.event === 'message:new' && parsed.payload?.conversationId && parsed.payload?.message) {
          const { conversationId, message } = parsed.payload;
          setThreads((prev) =>
            prev.map((t) => {
              if (t.id !== conversationId) return t;
              if (t.messages.some((m) => m.id === message.id)) return t;
              const mapped = {
                id: message.id,
                sender: (message.senderId === user.id ? 'me' : 'them') as 'me' | 'them',
                text: message.text,
                timestamp: message.timestamp,
                status: message.status,
              };
              return {
                ...t,
                lastTimestamp: message.timestamp,
                lastPreview: message.text,
                messages: [...t.messages, mapped],
              };
            })
          );
          if (message.senderId !== user.id && route !== 'messages') {
            setUnreadMessagesCount((c) => c + 1);
          }
        } else if (parsed.event === 'notification:new') {
          apiRequest<{ notifications: NotificationItem[] }>('/api/notifications')
            .then((r) => setNotifications(r.notifications || []))
            .catch(() => {});
        } else if (parsed.event === 'session:revoked') {
          setAccessToken(null);
          setUser(null);
          setRoute('signin');
          showToast(parsed.payload?.reason || 'Session ended.');
        }
      } catch {
        // Ignore malformed ws event
      }
    };

    return () => {
      sock.close();
      wsRef.current = null;
    };
  }, [user, route]);

  async function handleSwitchPersona(
    persona: 'student-l2' | 'student-l1' | 'owner' | 'admin'
  ) {
    const res = await apiRequest<{ accessToken: string; user: SessionUser }>(
      '/api/auth/demo-login',
      {
        method: 'POST',
        body: JSON.stringify({ persona }),
      }
    );
    setAccessToken(res.accessToken);
    setUnreadMessagesCount(persona === 'student-l2' ? 2 : 0);
    await syncWorkspaceForUser(res.user);
  }

  async function handleSignOut() {
    try {
      if (getAccessToken()) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // Ignore logout network error
    }
    setAccessToken(null);
    setUser(null);
    setRoute('signin');
  }

  async function handleOpenListingDetail(listingId: string) {
    setSelectedListingId(listingId);
    const res = await apiRequest<{
      listing: HousingListing;
      reviews: ListingReviewItem[];
    }>(`/api/listings/${listingId}`);
    setSelectedListingDetail(res.listing);
    setSelectedListingReviews(res.reviews || []);
    setRoute('housing-detail');
  }

  async function handleSendMessage(threadId: string, text: string) {
    const idempotencyKey = crypto.randomUUID();
    const sock = wsRef.current;
    if (sock && sock.readyState === WebSocket.OPEN) {
      sock.send(
        JSON.stringify({
          event: 'message:send',
          payload: { conversationId: threadId, text, idempotencyKey },
        })
      );
      return;
    }

    const res = await apiRequest<{
      message: { id: string; sender: 'me' | 'them'; text: string; timestamp: string; status?: string };
    }>(`/api/conversations/${threadId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, idempotencyKey }),
    });
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              lastTimestamp: res.message.timestamp,
              lastPreview: res.message.text,
              messages: t.messages.some((m) => m.id === res.message.id)
                ? t.messages
                : [...t.messages, res.message],
            }
          : t
      )
    );
  }

  if (booting) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center font-body text-body-md text-light-on-surface-variant">
        Loading Campus Connect...
      </div>
    );
  }

  if (route === 'signin' || !user) {
    return (
      <SignInView
        onRequestOtp={(mobile) =>
          apiRequest('/api/auth/otp/request', {
            method: 'POST',
            body: JSON.stringify({ mobile }),
          })
        }
        onVerifyOtp={async (mobile, otp, role) => {
          const res = await apiRequest<{ accessToken: string; user: SessionUser }>(
            '/api/auth/otp/verify',
            {
              method: 'POST',
              body: JSON.stringify({ mobile, otp, role }),
            }
          );
          setAccessToken(res.accessToken);
          await syncWorkspaceForUser(res.user);
        }}
        onSwitchPersona={handleSwitchPersona}
      />
    );
  }

  const activeListingForDetail =
    selectedListingDetail ||
    listings.find((l) => l.id === selectedListingId) ||
    listings[0] ||
    null;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body antialiased">
      {route !== 'housing-detail' && (
        <AppHeader
          route={route}
          roleMode={user.role}
          trustLevel={user.trustLevel}
          displayName={user.displayName}
          initials={user.initials}
          unreadMessagesCount={unreadMessagesCount}
          ownerEnquiryCount={ownerEnquiries.length}
          adminTab={adminTab}
          ownerTab={ownerTab}
          notifications={notifications}
          onNavigate={(nextRoute) => {
            setRoute(nextRoute);
            if (nextRoute === 'messages') {
              setUnreadMessagesCount(0);
            }
          }}
          onSetAdminTab={(t) => setAdminTab(t)}
          onSetOwnerTab={(t) => setOwnerTab(t)}
          onSwitchPersona={handleSwitchPersona}
          onMarkNotificationsRead={async () => {
            await apiRequest('/api/notifications/read-all', { method: 'POST' });
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          }}
          onSignOut={handleSignOut}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-light-inverse-surface text-light-inverse-on-surface px-gutter-lg py-gutter-md rounded-lg shadow-lg flex items-center justify-between gap-gutter-md font-body text-body-sm"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="font-label text-label-sm underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {route === 'roommates' && (
        <RoommateDiscoveryView
          trustLevel={user.trustLevel}
          candidates={candidates}
          loading={matchesLoading}
          trustGateMessage={trustGateMessage}
          onEditPreferences={() => setRoute('profile')}
          onGoVerification={() => setRoute('verification')}
          onSendRequest={async (candidateId) => {
            await apiRequest('/api/requests', {
              method: 'POST',
              body: JSON.stringify({ recipientId: candidateId }),
            });
            setCandidates((prev) =>
              prev.map((c) =>
                c.id === candidateId
                  ? { ...c, requestStatus: 'pending', requestDirection: 'outgoing' }
                  : c
              )
            );
            showToast('Roommate request sent.');
          }}
          onRespondRequest={async (requestId, action) => {
            await apiRequest(`/api/requests/${requestId}/respond`, {
              method: 'POST',
              body: JSON.stringify({ action }),
            });
            await loadStudentData(user);
            showToast(action === 'accept' ? 'Roommate request accepted!' : 'Request declined.');
          }}
          onOpenReportModal={(cand) =>
            setReportTarget({
              targetId: cand.id,
              targetName: cand.name,
              targetType: 'Student',
            })
          }
          onOpenMessages={() => {
            setUnreadMessagesCount(0);
            setRoute('messages');
          }}
        />
      )}

      {route === 'housing' && (
        <HousingSearchView
          listings={listings}
          loading={listingsLoading}
          onSelectListing={handleOpenListingDetail}
        />
      )}

      {route === 'housing-detail' && activeListingForDetail && (
        <HousingDetailView
          listing={activeListingForDetail}
          reviews={selectedListingReviews}
          trustLevel={user.trustLevel}
          onBack={() => setRoute('housing')}
          onSendEnquiry={async (listingId, moveInDate, message) => {
            await apiRequest(`/api/listings/${listingId}/enquiries`, {
              method: 'POST',
              body: JSON.stringify({ moveInDate, message }),
            });
            showToast('Enquiry sent to property owner.');
          }}
          onAddReview={async (listingId, rating, text) => {
            const res = await apiRequest<{ review: ListingReviewItem }>(
              `/api/listings/${listingId}/reviews`,
              {
                method: 'POST',
                body: JSON.stringify({ rating, text }),
              }
            );
            setSelectedListingReviews((prev) => [res.review, ...prev]);
            showToast('Review posted.');
          }}
          onOpenReportModal={(listing) =>
            setReportTarget({
              targetId: listing.id,
              targetName: listing.title,
              targetType: 'Listing',
            })
          }
        />
      )}

      {route === 'messages' && (
        <ChatSafetyView
          threads={threads}
          activeThreadId={activeThreadId}
          onSelectThread={(id) => setActiveThreadId(id)}
          onSendMessage={handleSendMessage}
          onToggleBlock={async (participantId, currentlyBlocked) => {
            if (currentlyBlocked) {
              await apiRequest(`/api/blocks/${participantId}`, { method: 'DELETE' });
              showToast('User unblocked.');
            } else {
              await apiRequest('/api/blocks', {
                method: 'POST',
                body: JSON.stringify({ targetUserId: participantId }),
              });
              showToast('User blocked in both directions.');
            }
            const convRes = await apiRequest<{ threads: ApiChatThread[] }>('/api/conversations');
            setThreads(convRes.threads || []);
          }}
          onOpenReportModal={(thread) =>
            setReportTarget({
              targetId: thread.participantId,
              targetName: thread.participantName,
              targetType: 'Student',
            })
          }
        />
      )}

      {route === 'verification' && (
        <VerificationCenterView
          trustLevel={user.trustLevel}
          phoneMasked={phoneMasked}
          l2ApprovedDate={user.l2ApprovedDate || null}
          collegeEmail={user.collegeEmail || null}
          documents={verificationDocs}
          onRequestEmailOtp={(email) =>
            apiRequest('/api/verification/college-email/request-otp', {
              method: 'POST',
              body: JSON.stringify({ email }),
            })
          }
          onVerifyEmailOtp={async (email, otp) => {
            const res = await apiRequest<{ user: SessionUser }>(
              '/api/verification/college-email/verify-otp',
              {
                method: 'POST',
                body: JSON.stringify({ email, otp }),
              }
            );
            setUser(res.user);
            showToast('Level 3 Verified Student badge unlocked!');
          }}
          onUploadDocument={async (file, docType, govIdNumber) => {
            const form = new FormData();
            form.append('file', file);
            form.append('docType', docType);
            if (govIdNumber) form.append('govIdNumber', govIdNumber);
            const res = await apiRequest<{ document: VerificationDocument }>(
              '/api/verification/upload',
              {
                method: 'POST',
                body: form,
              }
            );
            setVerificationDocs((prev) => [res.document, ...prev]);
          }}
        />
      )}

      {route === 'profile' && profile && (
        <ProfilePreferencesView
          profile={profile}
          onSaveProfile={async (updated) => {
            const res = await apiRequest<{ user: SessionUser; profile: StudentProfile }>(
              '/api/profile',
              {
                method: 'PUT',
                body: JSON.stringify(updated),
              }
            );
            setUser(res.user);
            setProfile(res.profile);
            if (res.user.trustLevel !== 'L1') {
              const matchRes = await apiRequest<{ candidates: ApiCandidate[] }>('/api/matches');
              setCandidates(matchRes.candidates || []);
            }
          }}
          onSavedNavigateRoommates={() => setRoute('roommates')}
        />
      )}

      {route === 'owner' && (
        <OwnerDashboardView
          tab={ownerTab}
          listings={ownerListings}
          enquiries={ownerEnquiries}
          onSetTab={setOwnerTab}
          onOpenNewListing={() => setListingModalState({ open: true })}
          onOpenEditListing={(listing) => setListingModalState({ open: true, editing: listing })}
          onReplyEnquiry={async (enquiryId, reply) => {
            await apiRequest(`/api/owner/enquiries/${enquiryId}/reply`, {
              method: 'POST',
              body: JSON.stringify({ reply }),
            });
            await loadOwnerData();
            showToast('Reply sent to student.');
          }}
        />
      )}

      {route === 'admin' && (
        <AdminConsoleView
          tab={adminTab}
          docQueue={adminDocQueue}
          allListings={adminAllListings}
          suspendedAccounts={adminSuspended}
          reports={adminReports}
          auditLogs={adminAuditLogs}
          users={adminUsers}
          onApproveDoc={async (docId) => {
            await apiRequest(`/api/admin/documents/${docId}/decision`, {
              method: 'POST',
              body: JSON.stringify({ decision: 'approve' }),
            });
            await loadAdminData();
            showToast('Admission document approved & audit event recorded.');
          }}
          onOpenRejectDoc={(doc) =>
            setRejectModal({
              kind: 'doc',
              id: doc.id,
              subject: doc.studentName,
            })
          }
          onInspectDoc={async (docId) => {
            const res = await apiRequest<{
              document: {
                fileName: string;
                mimeType: string;
                sizeBytes: number;
                duplicateIdFlag: boolean;
              };
            }>(`/api/admin/documents/${docId}/access`);
            await loadAdminData();
            return res.document;
          }}
          onApproveListing={async (listingId) => {
            await apiRequest(`/api/admin/listings/${listingId}/decision`, {
              method: 'POST',
              body: JSON.stringify({ decision: 'approve' }),
            });
            await loadAdminData();
            showToast('Listing approved and published to Housing Search.');
          }}
          onOpenRejectListing={(listing) =>
            setRejectModal({
              kind: 'listing',
              id: listing.id,
              subject: listing.title,
            })
          }
          onAccountDecision={async (userId, decision, reason) => {
            await apiRequest(`/api/admin/users/${userId}/decision`, {
              method: 'POST',
              body: JSON.stringify({ decision, reason }),
            });
            await loadAdminData();
            showToast(`Account decision (${decision}) recorded in audit log.`);
          }}
          onSearchUsers={async (query) => {
            await loadAdminData(query);
          }}
        />
      )}

      {/* Modals */}
      {reportTarget && (
        <ReportModal
          targetName={reportTarget.targetName}
          targetType={reportTarget.targetType}
          onClose={() => setReportTarget(null)}
          onSubmit={async (category, details) => {
            const res = await apiRequest<{
              distinctReporterCount: number;
              autoSuspended: boolean;
            }>('/api/reports', {
              method: 'POST',
              body: JSON.stringify({
                targetId: reportTarget.targetId,
                targetName: reportTarget.targetName,
                targetType: reportTarget.targetType,
                category,
                details,
              }),
            });
            showToast(
              res.autoSuspended
                ? 'Report logged. Account auto-suspended after 3 distinct reporters.'
                : `Safety report submitted (${res.distinctReporterCount}/3 threshold).`
            );
          }}
        />
      )}

      {rejectModal && (
        <RejectReasonModal
          title={rejectModal.kind === 'doc' ? 'Reject admission document' : 'Reject property listing'}
          subject={rejectModal.subject}
          onClose={() => setRejectModal(null)}
          onConfirm={async (reason) => {
            const endpoint =
              rejectModal.kind === 'doc'
                ? `/api/admin/documents/${rejectModal.id}/decision`
                : `/api/admin/listings/${rejectModal.id}/decision`;
            await apiRequest(endpoint, {
              method: 'POST',
              body: JSON.stringify({ decision: 'reject', reason }),
            });
            await loadAdminData();
            showToast('Rejection recorded in immutable audit log.');
          }}
        />
      )}

      {listingModalState.open && (
        <ListingFormModal
          initial={
            listingModalState.editing
              ? {
                  id: listingModalState.editing.id,
                  title: listingModalState.editing.title,
                  type: listingModalState.editing.type,
                  area: listingModalState.editing.area,
                  rent: listingModalState.editing.rent,
                  deposit: listingModalState.editing.deposit,
                  occupancy: listingModalState.editing.occupancy,
                  houseRules: listingModalState.editing.houseRules,
                  amenitiesText: listingModalState.editing.amenitiesText,
                }
              : undefined
          }
          onClose={() => setListingModalState({ open: false })}
          onSubmit={async (data: {
            id?: string;
            title: string;
            type: PropertyType;
            area: string;
            rent: number;
            deposit: number;
            occupancy: string;
            houseRules: string;
            amenitiesText: string;
          }) => {
            if (data.id) {
              await apiRequest(`/api/owner/listings/${data.id}`, {
                method: 'PUT',
                body: JSON.stringify(data),
              });
              showToast('Property draft updated.');
            } else {
              await apiRequest('/api/owner/listings', {
                method: 'POST',
                body: JSON.stringify(data),
              });
              showToast('New listing submitted for admin approval.');
            }
            await loadOwnerData();
          }}
        />
      )}
    </div>
  );
}
