import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { getSocket } from '../lib/socket';

export default function MatchesTab({
  user,
  activeMatchId,
  onSelectMatch,
  onUnreadChange,
}) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [thread, setThread] = useState(null); // { match, partner, messages }
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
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

  // Load selected conversation thread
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
          // Join Socket.IO room for this match
          getSocket().emit('join_match', activeMatchId);
          fetchMatches();
        }
      })
      .catch((err) => console.error('Failed to load messages:', err));

    return () => {
      cancelled = true;
    };
  }, [activeMatchId, fetchMatches]);

  // Listen for real-time incoming messages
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

  // Chat Thread View
  if (activeMatchId && thread) {
    const { match, partner, messages } = thread;
    const origin = match.originPromptOrMedia;

    return (
      <div className="flex flex-col h-[calc(100vh-64px)] bg-[#FFFEFD]">
        {/* Header */}
        <header className="h-[56px] px-4 border-b border-[#E6E2DC] flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSelectMatch(null)}
            className="w-9 h-9 rounded-full hover:bg-[#F7F5F2] flex items-center justify-center text-[#1A1A1A] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>
          {partner?.media?.[0]?.url && (
            <img
              src={partner.media[0].url}
              alt={partner.name}
              className="w-9 h-9 rounded-full object-cover border border-[#E6E2DC]"
            />
          )}
          <h2 className="text-[17px] font-bold text-[#1A1A1A]">
            {partner?.name || 'Match'}
          </h2>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {/* Pinned Opening Context Card per DESIGN.md */}
          {origin && (origin.snapshotText || origin.openingComment) && (
            <div className="bg-[#F4ECF3] rounded-[12px] p-3 mb-4 border border-[#E6E2DC]">
              {origin.itemType === 'MEDIA' && origin.snapshotText ? (
                <div className="flex items-center gap-3">
                  <img
                    src={origin.snapshotText}
                    alt="Liked moment"
                    className="w-12 h-12 rounded-[8px] object-cover shrink-0"
                  />
                  <div>
                    <p className="text-[12px] font-semibold text-[#67295F]">
                      Matched on this photo
                    </p>
                    {origin.openingComment && (
                      <p className="text-[14px] text-[#1A1A1A] mt-0.5">
                        &ldquo;{origin.openingComment}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  {origin.snapshotText && (
                    <p className="text-[12px] font-semibold text-[#67295F]">
                      {origin.snapshotText}
                    </p>
                  )}
                  {origin.openingComment && (
                    <p className="text-[14px] text-[#1A1A1A] mt-1">
                      &ldquo;{origin.openingComment}&rdquo;
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {messages.length === 0 && (
            <p className="text-center text-[13px] text-[#7A7A7A] py-8">
              Say hello to start the conversation.
            </p>
          )}

          {messages.map((msg) => {
            const isMine = msg.senderId === user.id;
            return (
              <div
                key={msg._id}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[78%] px-4 py-2.5 text-[15px] leading-[1.4] ${
                    isMine
                      ? 'bg-[#67295F] text-[#FFFEFD] rounded-[18px] rounded-br-[4px]'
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

        {/* Minimal Composer Bar */}
        <form
          onSubmit={handleSendMessage}
          className="px-4 py-3 border-t border-[#E6E2DC] bg-[#FFFEFD] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#EFECE8] text-[15px] text-[#1A1A1A] placeholder:text-[#7A7A7A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            aria-label="Send message"
            className="w-[42px] h-[42px] rounded-full bg-[#67295F] hover:bg-[#521F4B] text-[#FFFEFD] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
          >
            <Send className="w-4 h-4" strokeWidth={2} />
          </button>
        </form>
      </div>
    );
  }

  // Matches List View
  const newMatches = matches.filter((m) => !m.lastMessage);
  const activeThreads = matches.filter((m) => m.lastMessage);

  return (
    <div className="px-4 pt-6 pb-24">
      <h1 className="font-serif text-[28px] leading-[1.2] text-[#1A1A1A] mb-5">
        Matches
      </h1>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-[12px] bg-[#EAE6E0] animate-pulse" />
          ))}
        </div>
      )}

      {!loading && matches.length === 0 && (
        <div className="bg-[#FFFEFD] rounded-[14px] border border-[#E6E2DC] p-8 text-center">
          <p className="font-serif text-[22px] text-[#1A1A1A]">No matches yet</p>
          <p className="text-[14px] text-[#484848] mt-1.5">
            Like a photo or prompt on Discover to start a conversation.
          </p>
        </div>
      )}

      {/* Horizontal row of new (unmessaged) matches */}
      {!loading && newMatches.length > 0 && (
        <div className="mb-6">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#7A7A7A] mb-3">
            Your Turn
          </p>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
            {newMatches.map((m) => (
              <button
                key={m._id}
                type="button"
                onClick={() => onSelectMatch(m._id)}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#67295F] p-0.5 bg-[#FFFEFD]">
                  {m.partner?.media?.[0]?.url && (
                    <img
                      src={m.partner.media[0].url}
                      alt={m.partner.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  )}
                </div>
                <span className="text-[13px] font-semibold text-[#1A1A1A]">
                  {m.partner?.name || 'Match'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Vertical list of active conversations */}
      {!loading && activeThreads.length > 0 && (
        <div className="bg-[#FFFEFD] rounded-[14px] border border-[#E6E2DC] divide-y divide-[#E6E2DC]">
          {activeThreads.map((m) => (
            <button
              key={m._id}
              type="button"
              onClick={() => onSelectMatch(m._id)}
              className="w-full flex items-center gap-3.5 p-3.5 text-left hover:bg-[#F7F5F2] transition cursor-pointer"
            >
              <div className="w-13 h-13 rounded-full overflow-hidden border border-[#E6E2DC] shrink-0 bg-[#EFECE8]">
                {m.partner?.media?.[0]?.url && (
                  <img
                    src={m.partner.media[0].url}
                    alt={m.partner.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-[15px] font-bold text-[#1A1A1A] truncate">
                    {m.partner?.name || 'Match'}
                  </p>
                  {m.unreadCount > 0 && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#67295F] shrink-0" />
                  )}
                </div>
                <p className="text-[13px] text-[#484848] truncate mt-0.5">
                  {m.lastMessage?.senderId === user.id ? 'You: ' : ''}
                  {m.lastMessage?.text}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
