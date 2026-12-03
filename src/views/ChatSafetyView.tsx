import { useState, type FormEvent } from 'react';
import { SafeImage } from '../components/SafeImage';

export interface ApiChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  timestamp: string;
  status?: string;
}

export interface ApiChatThread {
  id: string;
  participantId: string;
  participantName: string;
  participantAvatar: string;
  verificationBadge: 'L3 Verified' | 'L2 Approved' | 'Verified Owner';
  subtitle: string;
  lastTimestamp: string;
  lastPreview: string;
  blocked: boolean;
  blockedByMe: boolean;
  messages: ApiChatMessage[];
}

interface ChatSafetyViewProps {
  threads: ApiChatThread[];
  activeThreadId: string;
  onSelectThread: (threadId: string) => void;
  onSendMessage: (threadId: string, text: string) => Promise<void>;
  onToggleBlock: (participantId: string, currentlyBlocked: boolean) => Promise<void>;
  onOpenReportModal: (thread: ApiChatThread) => void;
}

export function ChatSafetyView({
  threads,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onToggleBlock,
  onOpenReportModal,
}: ChatSafetyViewProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!activeThread || !draft.trim() || activeThread.blocked) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);
    try {
      await onSendMessage(activeThread.id, text);
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
      {/* Conversations List */}
      <aside
        className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        aria-label="Direct conversations"
      >
        <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant">
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Direct messages
          </h1>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            1-to-1 only
          </span>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          {threads.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant p-gutter-md">
              No active conversations yet. Send or accept a roommate request to start chatting.
            </p>
          ) : (
            threads.map((thread) => {
              const active = activeThread?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => onSelectThread(thread.id)}
                  className={`w-full text-left p-gutter-md rounded-md flex items-center gap-gutter-md cursor-pointer transition-colors duration-state-change ease-state-change ${
                    active
                      ? 'bg-light-surface-container-low border border-light-primary'
                      : 'hover:bg-light-surface-container-low border border-transparent'
                  }`}
                >
                  <SafeImage
                    src={thread.participantAvatar}
                    alt={`Portrait of ${thread.participantName}`}
                    fallbackLabel={thread.participantName}
                    variant="avatar"
                    className="w-11 h-11 rounded-full object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span className="font-title text-title-md text-light-on-surface truncate">
                        {thread.participantName}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums shrink-0">
                        {thread.lastTimestamp}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {thread.blocked ? 'Conversation blocked' : thread.lastPreview}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Chat Thread */}
      <section
        className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg flex flex-col justify-between overflow-hidden min-h-[540px]"
        aria-label="Active conversation"
      >
        {activeThread ? (
          <>
            {/* Thread Header with Safety Controls */}
            <div className="px-gutter-xl py-gutter-lg border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <SafeImage
                  src={activeThread.participantAvatar}
                  alt={`Portrait of ${activeThread.participantName}`}
                  fallbackLabel={activeThread.participantName}
                  variant="avatar"
                  className="w-11 h-11 rounded-full object-cover shrink-0"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      {activeThread.participantName}
                    </h2>
                    <span
                      role="status"
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                        activeThread.verificationBadge === 'L3 Verified'
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-light-secondary-container text-light-on-secondary-container'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-label-md material-symbols-filled"
                        aria-hidden="true"
                      >
                        verified
                      </span>
                      <span>{activeThread.verificationBadge}</span>
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {activeThread.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() =>
                    onToggleBlock(activeThread.participantId, activeThread.blockedByMe)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md whitespace-nowrap hover:bg-light-surface-container-low cursor-pointer"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    {activeThread.blockedByMe ? 'lock_open' : 'block'}
                  </span>
                  <span>{activeThread.blockedByMe ? 'Unblock' : 'Block'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReportModal(activeThread)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest text-light-error border border-light-outline-variant font-label text-label-md whitespace-nowrap hover:bg-light-error-container cursor-pointer"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    flag
                  </span>
                  <span>Report</span>
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="p-gutter-xl flex-1 flex flex-col gap-gutter-lg bg-light-surface overflow-y-auto max-h-[420px]">
              {activeThread.messages.map((msg) =>
                msg.sender === 'them' ? (
                  <div
                    key={msg.id}
                    className="self-start max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-1"
                  >
                    <p className="font-body text-body-md text-light-on-surface">{msg.text}</p>
                    <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                ) : (
                  <div
                    key={msg.id}
                    className="self-end max-w-md bg-light-primary text-light-on-primary rounded-lg p-gutter-md flex flex-col gap-1"
                  >
                    <p className="font-body text-body-md">{msg.text}</p>
                    <span className="font-label text-label-sm text-light-on-primary tabular-nums">
                      {msg.timestamp} · {msg.status || 'Delivered'}
                    </span>
                  </div>
                )
              )}

              {activeThread.blocked && (
                <div className="self-center px-gutter-lg py-gutter-sm rounded-md bg-light-error-container text-light-on-error-container font-body text-body-sm">
                  Messaging is disabled in both directions while a block is active.
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="p-gutter-lg bg-light-surface-container-lowest border-t border-light-outline-variant flex items-center gap-gutter-md"
            >
              <label htmlFor="chat-input" className="sr-only">
                Write a message
              </label>
              <input
                id="chat-input"
                type="text"
                disabled={activeThread.blocked}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  activeThread.blocked
                    ? 'Conversation blocked'
                    : `Message ${activeThread.participantName}...`
                }
                className="flex-1 rounded-full border border-light-outline-variant bg-light-surface px-gutter-lg py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={activeThread.blocked || sending || !draft.trim()}
                className="inline-flex items-center gap-gutter-xs px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  send
                </span>
                <span>{sending ? 'Sending...' : 'Send'}</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-gutter-xl text-light-on-surface-variant font-body text-body-md">
            Select a conversation to view messages.
          </div>
        )}
      </section>
    </main>
  );
}
