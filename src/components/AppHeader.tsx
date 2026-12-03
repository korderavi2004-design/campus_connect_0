import { useEffect, useRef, useState } from 'react';
import type { RoleMode, RouteId, TrustLevel } from '../types';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

interface AppHeaderProps {
  route: RouteId;
  roleMode: RoleMode;
  trustLevel: TrustLevel;
  displayName: string;
  initials: string;
  unreadMessagesCount: number;
  ownerEnquiryCount: number;
  adminTab: 'queue' | 'listings' | 'moderation';
  ownerTab: 'listings' | 'enquiries';
  notifications: NotificationItem[];
  onNavigate: (route: RouteId) => void;
  onSetAdminTab: (tab: 'queue' | 'listings' | 'moderation') => void;
  onSetOwnerTab: (tab: 'listings' | 'enquiries') => void;
  onSwitchPersona: (persona: 'student-l2' | 'student-l1' | 'owner' | 'admin') => void;
  onMarkNotificationsRead: () => void;
  onSignOut: () => void;
}

export function AppHeader({
  route,
  roleMode,
  trustLevel,
  displayName,
  initials,
  unreadMessagesCount,
  ownerEnquiryCount,
  adminTab,
  ownerTab,
  notifications,
  onNavigate,
  onSetAdminTab,
  onSetOwnerTab,
  onSwitchPersona,
  onMarkNotificationsRead,
  onSignOut,
}: AppHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const trustLabel =
    trustLevel === 'L3'
      ? 'L3 Verified'
      : trustLevel === 'L2'
        ? 'L2 Approved'
        : 'L1 Basic';

  const trustBadgeStyle =
    trustLevel === 'L3'
      ? 'bg-success-container text-on-success-container'
      : trustLevel === 'L2'
        ? 'bg-light-secondary-container text-light-on-secondary-container'
        : 'bg-warning-container text-on-warning-container';

  const trustIcon =
    trustLevel === 'L3' ? 'verified' : trustLevel === 'L2' ? 'fact_check' : 'pending';

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-xl min-w-0">
          <button
            type="button"
            onClick={() =>
              onNavigate(
                roleMode === 'owner'
                  ? 'owner'
                  : roleMode === 'admin'
                    ? 'admin'
                    : 'roommates'
              )
            }
            className="flex items-center gap-gutter-sm text-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-headline-md material-symbols-filled"
              aria-hidden="true"
            >
              {roleMode === 'admin' ? 'admin_panel_settings' : 'school'}
            </span>
            <span className="font-headline text-headline-md text-light-on-surface">
              {roleMode === 'admin' ? 'Campus Connect Admin' : 'Campus Connect'}
            </span>
          </button>

          {roleMode === 'student' && (
            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onNavigate('roommates')}
                aria-current={route === 'roommates' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change cursor-pointer ${
                  route === 'roommates'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${route === 'roommates' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  group
                </span>
                <span>Roommates</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('housing')}
                aria-current={route === 'housing' || route === 'housing-detail' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change cursor-pointer ${
                  route === 'housing' || route === 'housing-detail'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${route === 'housing' || route === 'housing-detail' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  apartment
                </span>
                <span>Housing</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('messages')}
                aria-current={route === 'messages' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change cursor-pointer ${
                  route === 'messages'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${route === 'messages' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  chat_bubble
                </span>
                <span>Messages</span>
                {unreadMessagesCount > 0 && (
                  <span
                    role="status"
                    className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums"
                  >
                    {unreadMessagesCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('verification')}
                aria-current={route === 'verification' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change cursor-pointer ${
                  route === 'verification'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${route === 'verification' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <span>Verification</span>
              </button>
            </nav>
          )}

          {roleMode === 'owner' && (
            <nav aria-label="Owner navigation" className="hidden lg:flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onSetOwnerTab('listings')}
                aria-current={ownerTab === 'listings' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  ownerTab === 'listings'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${ownerTab === 'listings' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  home_work
                </span>
                <span>My Listings</span>
              </button>

              <button
                type="button"
                onClick={() => onSetOwnerTab('enquiries')}
                aria-current={ownerTab === 'enquiries' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  ownerTab === 'enquiries'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${ownerTab === 'enquiries' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  inbox
                </span>
                <span>Enquiries</span>
                <span
                  role="status"
                  className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums"
                >
                  {ownerEnquiryCount}
                </span>
              </button>
            </nav>
          )}

          {roleMode === 'admin' && (
            <nav aria-label="Admin navigation" className="hidden lg:flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onSetAdminTab('queue')}
                aria-current={adminTab === 'queue' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  adminTab === 'queue'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${adminTab === 'queue' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  fact_check
                </span>
                <span>Document Queue</span>
              </button>

              <button
                type="button"
                onClick={() => onSetAdminTab('listings')}
                aria-current={adminTab === 'listings' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  adminTab === 'listings'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${adminTab === 'listings' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  apartment
                </span>
                <span>Owners &amp; Listings</span>
              </button>

              <button
                type="button"
                onClick={() => onSetAdminTab('moderation')}
                aria-current={adminTab === 'moderation' ? 'page' : undefined}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  adminTab === 'moderation'
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${adminTab === 'moderation' ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  report
                </span>
                <span>Moderation</span>
              </button>
            </nav>
          )}
        </div>

        {/* Right Zone */}
        <div ref={menuRef} className="relative flex items-center gap-gutter-md shrink-0">
          {roleMode === 'student' && (
            <button
              type="button"
              onClick={() => onNavigate('verification')}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap cursor-pointer ${trustBadgeStyle}`}
            >
              <span className="material-symbols-outlined text-label-lg material-symbols-filled" aria-hidden="true">
                {trustIcon}
              </span>
              <span>{trustLabel}</span>
            </button>
          )}

          {roleMode === 'owner' && (
            <span
              role="status"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-label-lg material-symbols-filled" aria-hidden="true">
                person_check
              </span>
              <span>Verified Owner</span>
            </span>
          )}

          {roleMode === 'admin' && (
            <span
              role="status"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md whitespace-nowrap"
            >
              <span>Audit Logging On</span>
            </span>
          )}

          {unreadNotifs > 0 && (
            <button
              type="button"
              aria-label={`Notifications (${unreadNotifs} unread)`}
              onClick={() => {
                setNotifOpen((v) => !v);
                setMenuOpen(false);
              }}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container border border-light-outline-variant cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                notifications
              </span>
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-light-secondary text-light-on-secondary font-label text-[10px] leading-4 text-center tabular-nums">
                {unreadNotifs}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label={`Account menu for ${displayName}`}
            aria-expanded={menuOpen}
            className={`w-9 h-9 rounded-full flex items-center justify-center font-label text-label-lg shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              roleMode === 'owner'
                ? 'bg-light-secondary text-light-on-secondary'
                : 'bg-light-primary text-light-on-primary'
            }`}
          >
            <span>{initials}</span>
          </button>

          {notifOpen && (
            <div className="absolute right-12 top-12 w-80 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-lg p-gutter-lg z-40 flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between pb-gutter-xs border-b border-light-outline-variant">
                <span className="font-title text-title-md text-light-on-surface">
                  Notifications
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onMarkNotificationsRead();
                    setNotifOpen(false);
                  }}
                  className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="flex flex-col gap-gutter-xs max-h-64 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant py-2">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className={`p-gutter-sm rounded-md ${
                        n.read ? 'bg-light-surface' : 'bg-light-surface-container-low'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-md text-light-on-surface">
                          {n.title}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                          {n.createdAt}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {n.body}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {menuOpen && (
            <div className="absolute right-0 top-12 w-64 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-lg p-gutter-sm z-40 flex flex-col gap-1">
              <div className="px-gutter-md py-gutter-sm border-b border-light-outline-variant">
                <p className="font-title text-title-md text-light-on-surface truncate">
                  {displayName}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {roleMode === 'student'
                    ? `Student · ${trustLabel}`
                    : roleMode === 'owner'
                      ? 'Verified Property Owner'
                      : 'Platform Moderator'}
                </p>
              </div>

              {roleMode === 'student' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('profile');
                    }}
                    className="w-full text-left px-gutter-md py-gutter-sm rounded-md hover:bg-light-surface-container-low font-body text-body-md text-light-on-surface flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      tune
                    </span>
                    <span>Profile &amp; Preferences</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('verification');
                    }}
                    className="w-full text-left px-gutter-md py-gutter-sm rounded-md hover:bg-light-surface-container-low font-body text-body-md text-light-on-surface flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      verified_user
                    </span>
                    <span>Verification Center</span>
                  </button>
                </>
              )}

              <div className="px-gutter-md pt-gutter-sm pb-1 text-label-sm font-label text-light-on-surface-variant border-t border-light-outline-variant mt-1">
                Switch workspace role
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSwitchPersona('student-l2');
                }}
                className="w-full text-left px-gutter-md py-1.5 rounded-md hover:bg-light-surface-container-low font-body text-body-sm text-light-on-surface cursor-pointer"
              >
                Student · L2 Approved (Aarav)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSwitchPersona('student-l1');
                }}
                className="w-full text-left px-gutter-md py-1.5 rounded-md hover:bg-light-surface-container-low font-body text-body-sm text-light-on-surface cursor-pointer"
              >
                Student · L1 Basic (Kabir)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSwitchPersona('owner');
                }}
                className="w-full text-left px-gutter-md py-1.5 rounded-md hover:bg-light-surface-container-low font-body text-body-sm text-light-on-surface cursor-pointer"
              >
                Owner Dashboard (Rajesh)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSwitchPersona('admin');
                }}
                className="w-full text-left px-gutter-md py-1.5 rounded-md hover:bg-light-surface-container-low font-body text-body-sm text-light-on-surface cursor-pointer"
              >
                Admin Console (ADM-01)
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSignOut();
                }}
                className="w-full text-left px-gutter-md py-gutter-sm mt-1 border-t border-light-outline-variant rounded-md hover:bg-light-error-container hover:text-light-on-error-container font-label text-label-md text-light-error flex items-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  logout
                </span>
                <span>Mobile OTP Sign-In</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Responsive mobile nav bar (< lg) */}
      {roleMode === 'student' && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-page-margin py-2 flex items-center gap-2 overflow-x-auto"
        >
          {(
            [
              ['roommates', 'Roommates'],
              ['housing', 'Housing'],
              ['messages', `Messages${unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ''}`],
              ['verification', 'Verification'],
              ['profile', 'Profile'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`px-3 py-1.5 rounded-full font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
                route === id || (id === 'housing' && route === 'housing-detail')
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
