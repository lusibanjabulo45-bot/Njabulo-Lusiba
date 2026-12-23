import {ArrowLeft, Loader2, MessageSquare, Music2, Send, User, X} from 'lucide-react';
import {type FormEvent, useEffect, useRef, useState} from 'react';
import type {BeatChatMessage, BeatChatThread, SocialProfile} from '../types/music';
import {
  fetchMyBeatChats,
  sendBeatChatMessage,
  subscribeBeatChatMessages,
} from '../utils/socialService';
import {CoverArtwork} from './CoverArtwork';

interface ProducerChatModalProps {
  isOpen: boolean;
  initialThread: BeatChatThread | null;
  currentUserAuthUid: string | null;
  currentProfile: SocialProfile | null;
  isOwner: boolean;
  onClose: () => void;
  onRequireLogin: (reason: string) => void;
  onNotice: (msg: string) => void;
}

export function ProducerChatModal({
  isOpen,
  initialThread,
  currentUserAuthUid,
  currentProfile,
  isOwner,
  onClose,
  onRequireLogin,
  onNotice,
}: ProducerChatModalProps) {
  const [threads, setThreads] = useState<BeatChatThread[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [activeThread, setActiveThread] = useState<BeatChatThread | null>(initialThread);
  const [messages, setMessages] = useState<BeatChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveThread(initialThread);
    if (!initialThread && currentUserAuthUid) {
      setLoadingThreads(true);
      void fetchMyBeatChats(isOwner)
        .then((list) => setThreads(list))
        .catch(() => {})
        .finally(() => setLoadingThreads(false));
    }
  }, [currentUserAuthUid, initialThread, isOpen, isOwner]);

  useEffect(() => {
    if (!isOpen || !activeThread) {
      setMessages([]);
      return;
    }
    const unsub = subscribeBeatChatMessages(activeThread.chatId, (msgs) => {
      setMessages(msgs);
    });
    return () => unsub();
  }, [activeThread, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages.length]);

  if (!isOpen) return null;

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    if (!currentUserAuthUid || !currentProfile) {
      onRequireLogin('Please login to message the producer.');
      return;
    }
    const text = draft.trim();
    if (!text) return;
    setSending(true);
    try {
      await sendBeatChatMessage(activeThread.chatId, currentProfile, text);
      setDraft('');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const partnerName = activeThread
    ? activeThread.buyerUid === currentUserAuthUid
      ? activeThread.producerName
      : activeThread.buyerName
    : '';
  const partnerPhoto = activeThread
    ? activeThread.buyerUid === currentUserAuthUid
      ? activeThread.producerPhotoUrl
      : activeThread.buyerPhotoUrl
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/90 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Producer Beat Chat"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[84vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#F5BE3F]/65 bg-[#0B0B0B] text-white gold-glow sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {activeThread && !initialThread && (
              <button
                type="button"
                onClick={() => setActiveThread(null)}
                aria-label="Back to chats list"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black text-white hover:border-[#F5BE3F]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            {activeThread ? (
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F5BE3F]/50 bg-black">
                  {partnerPhoto ? (
                    <img
                      src={partnerPhoto}
                      alt={partnerName}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <User className="h-4 w-4 text-[#F5BE3F]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-white">{partnerName}</p>
                  <p className="truncate text-[11px] font-bold text-[#F5BE3F]">
                    {activeThread.beatTitle} · {activeThread.beatPrice}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-base font-extrabold tracking-wide text-[#F5BE3F]">
                  PRODUCER MESSAGES
                </h2>
                <p className="text-[11px] text-white/60">SibaTune Beat Inquiries</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/75 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Thread list OR Active conversation */}
        {!activeThread ? (
          <div className="flex-1 overflow-y-auto p-4">
            {!currentUserAuthUid ? (
              <div className="rounded-2xl border border-white/15 bg-black p-6 text-center">
                <MessageSquare className="mx-auto h-9 w-9 text-[#F5BE3F]" />
                <p className="mt-3 text-sm font-bold text-white">Sign in to message producers</p>
                <button
                  type="button"
                  onClick={() => onRequireLogin('Login to view or send beat messages.')}
                  className="mt-4 min-h-[42px] rounded-xl bg-[#F5BE3F] px-5 text-xs font-extrabold text-black"
                >
                  LOGIN NOW
                </button>
              </div>
            ) : loadingThreads ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs font-bold text-[#F5BE3F]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading messages...</span>
              </div>
            ) : threads.length === 0 ? (
              <div className="rounded-2xl border border-white/15 bg-black p-8 text-center">
                <Music2 className="mx-auto h-9 w-9 text-[#F5BE3F]" />
                <p className="mt-3 text-sm font-bold text-white">No beat chats yet</p>
                <p className="mt-1 text-xs text-white/60">
                  Open any Beat in Library or Search and tap &ldquo;I Want This Beat&rdquo; to message the producer.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {threads.map((thread) => {
                  const otherName =
                    thread.buyerUid === currentUserAuthUid
                      ? thread.producerName
                      : thread.buyerName;
                  return (
                    <button
                      key={thread.chatId}
                      type="button"
                      onClick={() => setActiveThread(thread)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-black p-3 text-left transition hover:border-[#F5BE3F]"
                    >
                      <CoverArtwork
                        coverDataUrl={thread.beatCoverDataUrl}
                        alt={thread.beatTitle}
                        watermarkSize="xs"
                        className="h-12 w-12 shrink-0 rounded-xl border border-[#F5BE3F]/40"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-extrabold text-white">{otherName}</p>
                          <span className="shrink-0 rounded-full bg-[#F5BE3F]/20 px-2 py-0.5 text-[10px] font-black text-[#F5BE3F]">
                            {thread.beatPrice}
                          </span>
                        </div>
                        <p className="truncate text-xs font-semibold text-[#FFD700]">
                          {thread.beatTitle}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-white/60">{thread.lastMessage}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Pinned Beat Context Strip */}
            <div className="flex items-center gap-3 border-b border-white/10 bg-[#14110A] px-4 py-2.5">
              <CoverArtwork
                coverDataUrl={activeThread.beatCoverDataUrl}
                alt={activeThread.beatTitle}
                watermarkSize="xs"
                className="h-10 w-10 shrink-0 rounded-lg border border-[#F5BE3F]/45"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-white">
                  {activeThread.beatTitle}
                </p>
                <p className="truncate text-[11px] text-white/65">
                  Prod. by {activeThread.producerName}
                  {activeThread.beatMood ? ` · ${activeThread.beatMood}` : ''}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-[#F5BE3F] px-2.5 py-1 text-xs font-black text-black">
                {activeThread.beatPrice}
              </span>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-xs text-white/55">
                  Start chatting with {partnerName} about &ldquo;{activeThread.beatTitle}&rdquo;.
                </p>
              ) : (
                messages.map((msg) => {
                  const mine = msg.senderUid === currentUserAuthUid;
                  return (
                    <div
                      key={msg.messageId}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <span className="mb-0.5 px-1 text-[10px] font-semibold text-white/50">
                        {mine ? 'You' : msg.senderName}
                      </span>
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          mine
                            ? 'rounded-br-sm bg-[#F5BE3F] font-semibold text-black'
                            : 'rounded-bl-sm border border-white/15 bg-[#161616] text-white'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-white/10 bg-black px-3.5 py-3"
            >
              <input
                type="text"
                value={draft}
                maxLength={1000}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message to the producer..."
                className="min-h-[44px] flex-1 rounded-full border border-white/15 bg-[#121212] px-4 text-xs text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5BE3F] text-black transition hover:bg-[#FFD05B] disabled:opacity-40"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
