import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Flag,
  HeartHandshake,
  MoreHorizontal,
  Send,
  UserX,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { getSocket } from '../lib/socket';
import { SPRING_SMOOTH, SPRING_SNAPPY } from '../lib/motion';
import VaulSheet from './VaulSheet';

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

function MatchRow({ match, myUserId, selected, onSelect }) {
  const badge =
    match.badge !== undefined
      ? match.badge
      : !match.lastMessage
        ? 'START_CHAT'
        : match.lastMessage.senderId !== myUserId
          ? 'YOUR_TURN'
          : null;

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      transition={SPRING_SNAPPY}
      onClick={() => onSelect(match._id)}
      className={`w-full flex items-center gap-3.5 px-4 py-3.5 text-left transition-colors cursor-pointer ${
        selected ? 'bg-[#F5F4F2]' : 'bg-[#FFFFFF] hover:bg-[#F5F4F2]/60'
      }`}
    >
      <div className="w-[54px] h-[54px] rounded-full overflow-hidden border border-[#EAE7E2] shrink-0 bg-[#EAE7E2]">
        {match.partner?.media?.[0]?.url && (
          <img
            src={match.partner.media[0].url}
            alt={match.partner.name}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] font-bold text-[#1A1A1A] truncate">
            {match.partner?.name || 'Match'}
          </p>

          {badge === 'START_CHAT' && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#0E625E] text-[#FFFFFF] text-[11px] font-semibold shrink-0">
              Start chat
            </span>
          )}
          {badge === 'YOUR_TURN' && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#67295F] text-[#FFFFFF] text-[11px] font-semibold shrink-0">
              Your turn
            </span>
          )}
        </div>

        <p className="text-[13px] text-[#525252] truncate mt-1">
          {match.lastMessage
            ? `${match.lastMessage.senderId === myUserId ? 'You: ' : ''}${match.lastMessage.text}`
            : match.originPromptOrMedia?.openingComment
              ? `"${match.originPromptOrMedia.openingComment}"`
              : 'Matched — say hello'}
        </p>
      </div>
    </motion.button>
  );
}

export default function MatchesTab({
  user,
  activeMatchId,
  onSelectMatch,
  onUnreadChange,
}) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inactiveOpen, setInactiveOpen] = useState(false);
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const bottomRef = useRef(null);

  const fetchMatches = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/matches');
      const list = data.matches || [];
      setMatches(list);
      const totalUnread = list.reduce((sum, m) => sum + (m.unreadCount || 0), 0);
      onUnreadChange?.(totalUnread);
    } catch (err) {
      console.error('Failed to load matches:', err);
    } finally {
      setLoading(false);
    }
  }, [onUnreadChange]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  useEffect(() => {
    if (!activeMatchId) {
      setThread(null);
      return;
    }

    let cancelled = false;
    apiFetch(`/api/matches/${activeMatchId}/messages`)
      .then((data) => {
        if (!cancelled) {
          setThread(data);
          setActionNotice('');
          getSocket().emit('join_match', activeMatchId);
          fetchMatches();
        }
      })
      .catch((err) => console.error('Failed to load messages:', err));

    return () => {
      cancelled = true;
    };
  }, [activeMatchId, fetchMatches]);

  useEffect(() => {
    const socket = getSocket();

    const handleNewMessage = (message) => {
      if (activeMatchId && String(message.matchId) === String(activeMatchId)) {
        setThread((prev) => {
          if (!prev) return prev;
          const alreadyExists = prev.messages.some(
            (m) => String(m._id) === String(message._id)
          );
          if (alreadyExists) return prev;
          return { ...prev, messages: [...prev.messages, message] };
        });
      }
      fetchMatches();
    };

    const handleMatchActivity = () => {
      fetchMatches();
    };

    socket.on('new_message', handleNewMessage);
    socket.on('match_activity', handleMatchActivity);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('match_activity', handleMatchActivity);
    };
  }, [activeMatchId, fetchMatches]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages?.length]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !activeMatchId || sending) return;

    setSending(true);
    getSocket().emit(
      'send_message',
      { matchId: activeMatchId, text: trimmed },
      (ack) => {
        setSending(false);
        if (ack?.ok) {
          setText('');
        }
      }
    );
  };

  const handleUnmatch = async () => {
    if (!activeMatchId) return;
    setActionsOpen(false);
    try {
      await apiFetch(`/api/matches/${activeMatchId}`, { method: 'DELETE' });
      onSelectMatch(null);
      setThread(null);
      fetchMatches();
    } catch (err) {
      console.error('Unmatch error:', err);
    }
  };

  const [now] = useState(() => Date.now());
  const activeMatches = matches.filter(
    (m) => now - new Date(m.lastMessageAt || m.createdAt).getTime() <= FOURTEEN_DAYS_MS
  );
  const inactiveMatches = matches.filter(
    (m) => now - new Date(m.lastMessageAt || m.createdAt).getTime() > FOURTEEN_DAYS_MS
  );

  const listPane = (
    <div
      className={`h-full bg-[#FFFFFF] flex flex-col border-r border-[#EAE7E2] ${
        activeMatchId ? 'hidden lg:flex lg:w-[340px] shrink-0' : 'w-full lg:w-[340px] shrink-0'
      }`}
    >
      <div className="px-5 pt-6 pb-4 border-b border-[#F0EDE8]">
        <h1 className="font-serif text-[28px] font-semibold leading-[1.2] text-[#1A1A1A]">
          Matches
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto pb-20 lg:pb-6">
        {loading && (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-[12px] bg-[#EAE7E2] animate-pulse" />
            ))}
          </div>
        )}

        {!loading && matches.length === 0 && (
          <div className="p-8 text-center">
            <p className="font-serif text-[22px] font-semibold text-[#1A1A1A]">
              No matches yet
            </p>
            <p className="text-[14px] text-[#525252] mt-1.5">
              Tap the Heart on any photo or prompt in Discover to start a conversation.
            </p>
          </div>
        )}

        {!loading && activeMatches.length > 0 && (
          <div className="divide-y divide-[#F0EDE8] border-b border-[#F0EDE8]">
            {activeMatches.map((m) => (
              <MatchRow
                key={m._id}
                match={m}
                myUserId={user.id}
                selected={String(activeMatchId) === String(m._id)}
                onSelect={onSelectMatch}
              />
            ))}
          </div>
        )}

        {/* Collapsible Inactive Chats Accordion */}
        {!loading && inactiveMatches.length > 0 && (
          <div className="border-b border-[#F0EDE8]">
            <button
              type="button"
              onClick={() => setInactiveOpen((o) => !o)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-[13px] font-semibold text-[#525252] hover:bg-[#F5F4F2] cursor-pointer"
            >
              <span>Inactive Chats ({inactiveMatches.length})</span>
              {inactiveOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            <AnimatePresence initial={false}>
              {inactiveOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={SPRING_SMOOTH}
                  className="overflow-hidden divide-y divide-[#F0EDE8]"
                >
                  {inactiveMatches.map((m) => (
                    <MatchRow
                      key={m._id}
                      match={m}
                      myUserId={user.id}
                      selected={String(activeMatchId) === String(m._id)}
                      onSelect={onSelectMatch}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );

  const chatPane = (
    <div
      className={`flex-1 h-full bg-[#FFFFFF] flex flex-col ${
        activeMatchId ? 'flex' : 'hidden lg:flex'
      }`}
    >
      {!activeMatchId || !thread ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#F5F4F2]">
          <p className="font-serif text-[24px] font-semibold text-[#1A1A1A]">
            Select a match to chat
          </p>
          <p className="text-[14px] text-[#525252] mt-1.5 max-w-[300px]">
            Your conversations open with the photo or prompt that brought you together.
          </p>
        </div>
      ) : (
        <>
          {/* Chat Header */}
          <header className="h-[58px] px-4 border-b border-[#EAE7E2] flex items-center justify-between shrink-0 bg-[#FFFFFF]">
            <div className="flex items-center gap-3 min-w-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.93 }}
                transition={SPRING_SNAPPY}
                onClick={() => onSelectMatch(null)}
                aria-label="Back to matches"
                className="lg:hidden w-9 h-9 rounded-full hover:bg-[#F5F4F2] flex items-center justify-center text-[#1A1A1A] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
              </motion.button>
              {thread.partner?.media?.[0]?.url && (
                <img
                  src={thread.partner.media[0].url}
                  alt={thread.partner.name}
                  className="w-9 h-9 rounded-full object-cover border border-[#EAE7E2] shrink-0"
                />
              )}
              <h2 className="text-[17px] font-bold text-[#1A1A1A] truncate">
                {thread.partner?.name || 'Match'}
              </h2>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              onClick={() => setActionsOpen(true)}
              aria-label="Chat actions"
              className="w-10 h-10 rounded-full hover:bg-[#F5F4F2] flex items-center justify-center text-[#525252] cursor-pointer"
            >
              <MoreHorizontal className="w-5 h-5" strokeWidth={1.75} />
            </motion.button>
          </header>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5 bg-[#FFFFFF]">
            {actionNotice && (
              <div className="p-3 rounded-[12px] bg-[#CBE3DF]/50 text-[#0E625E] text-[13px] text-center">
                {actionNotice}
              </div>
            )}

            {/* Pinned Opening Context Card */}
            {thread.match?.originPromptOrMedia &&
              (thread.match.originPromptOrMedia.snapshotText ||
                thread.match.originPromptOrMedia.openingComment) && (
                <div className="bg-[#F3EDF5] rounded-[12px] p-3.5 mb-4 border border-[#EAE7E2]">
                  {thread.match.originPromptOrMedia.itemType === 'MEDIA' &&
                  thread.match.originPromptOrMedia.snapshotText ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={thread.match.originPromptOrMedia.snapshotText}
                        alt="Liked moment"
                        className="w-12 h-12 rounded-[8px] object-cover shrink-0"
                      />
                      <div>
                        <p className="text-[12px] font-semibold text-[#67295F]">
                          Matched on this photo
                        </p>
                        {thread.match.originPromptOrMedia.openingComment && (
                          <p className="text-[14px] text-[#1A1A1A] mt-0.5">
                            &ldquo;{thread.match.originPromptOrMedia.openingComment}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      {thread.match.originPromptOrMedia.snapshotText && (
                        <p className="text-[12px] font-semibold text-[#67295F]">
                          {thread.match.originPromptOrMedia.snapshotText}
                        </p>
                      )}
                      {thread.match.originPromptOrMedia.openingComment && (
                        <p className="text-[14px] text-[#1A1A1A] mt-1">
                          &ldquo;{thread.match.originPromptOrMedia.openingComment}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

            {thread.messages.length === 0 && (
              <p className="text-center text-[13px] text-[#8A8A8A] py-8">
                Say hello to start the conversation.
              </p>
            )}

            {thread.messages.map((msg) => {
              const isMine = msg.senderId === user.id;
              return (
                <div
                  key={msg._id}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[78%] px-4 py-2.5 text-[15px] leading-[1.4] ${
                      isMine
                        ? 'bg-[#67295F] text-[#FFFFFF] rounded-[18px] rounded-br-[4px]'
                        : 'bg-[#EFECE8] text-[#1A1A1A] rounded-[18px] rounded-bl-[4px]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Rounded Pill Input Composer */}
          <form
            onSubmit={handleSendMessage}
            className="px-4 py-3 border-t border-[#EAE7E2] bg-[#FFFFFF] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 px-4 py-2.5 rounded-full bg-[#F5F4F2] border border-[#EAE7E2] focus:border-[#1A1A1A] text-[15px] text-[#1A1A1A] placeholder:text-[#8A8A8A] focus:outline-none"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              disabled={!text.trim() || sending}
              aria-label="Send message"
              className="w-[44px] h-[44px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" strokeWidth={2} />
            </motion.button>
          </form>
        </>
      )}

      {/* Chat ... Vaul Action Sheet */}
      <VaulSheet
        open={actionsOpen}
        onOpenChange={setActionsOpen}
        title="Conversation options"
        description="Manage this match or report an issue."
      >
        <div className="px-5 pb-6 pt-2 space-y-1">
          <button
            type="button"
            onClick={() => {
              setActionsOpen(false);
              setActionNotice('Glad to hear it! Marked as We Met.');
            }}
            className="w-full py-3.5 px-3 rounded-[12px] hover:bg-[#F5F4F2] flex items-center gap-3 text-[15px] font-medium text-[#1A1A1A] cursor-pointer"
          >
            <HeartHandshake className="w-4 h-4 text-[#0E625E]" strokeWidth={1.75} />
            <span>We Met</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActionsOpen(false);
              onSelectMatch(null);
            }}
            className="w-full py-3.5 px-3 rounded-[12px] hover:bg-[#F5F4F2] flex items-center gap-3 text-[15px] font-medium text-[#1A1A1A] cursor-pointer"
          >
            <EyeOff className="w-4 h-4 text-[#525252]" strokeWidth={1.75} />
            <span>Hide conversation</span>
          </button>
          <button
            type="button"
            onClick={handleUnmatch}
            className="w-full py-3.5 px-3 rounded-[12px] hover:bg-[#F5F4F2] flex items-center gap-3 text-[15px] font-medium text-[#D45847] cursor-pointer"
          >
            <UserX className="w-4 h-4 text-[#D45847]" strokeWidth={1.75} />
            <span>Unmatch</span>
          </button>
          <button
            type="button"
            onClick={handleUnmatch}
            className="w-full py-3.5 px-3 rounded-[12px] hover:bg-[#F5F4F2] flex items-center gap-3 text-[15px] font-medium text-[#D45847] cursor-pointer"
          >
            <Flag className="w-4 h-4 text-[#D45847]" strokeWidth={1.75} />
            <span>Report</span>
          </button>
        </div>
      </VaulSheet>
    </div>
  );

  return (
    <div className="h-full w-full flex overflow-hidden">
      {listPane}
      {chatPane}
    </div>
  );
}
