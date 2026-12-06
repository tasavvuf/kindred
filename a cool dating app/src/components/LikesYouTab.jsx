import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Heart, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { getAgeFromDob } from '../utils/formatters';
import ProfileCardView from './ProfileCardView';

export default function LikesYouTab({ onLikesCountChange, onMatched }) {
  const [likes, setLikes] = useState([]);
  const [sortBy, setSortBy] = useState('recent');
  const [loading, setLoading] = useState(true);
  const [selectedLike, setSelectedLike] = useState(null);
  const [acting, setActing] = useState(false);

  const fetchLikes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/api/likes-you?sort=${sortBy}`);
      const list = data.likes || [];
      setLikes(list);
      onLikesCountChange?.(list.length);
    } catch (err) {
      console.error('Failed to load likes:', err);
    } finally {
      setLoading(false);
    }
  }, [sortBy, onLikesCountChange]);

  useEffect(() => {
    fetchLikes();
  }, [fetchLikes]);

  const handleDecision = async (likeItem, action) => {
    setActing(true);
    try {
      const res = await apiFetch('/api/interactions', {
        method: 'POST',
        body: JSON.stringify({
          targetId: likeItem.sender.userId,
          action,
          targetItemType: likeItem.targetItemType || 'PROFILE',
        }),
      });

      setLikes((prev) => {
        const next = prev.filter((l) => l._id !== likeItem._id);
        onLikesCountChange?.(next.length);
        return next;
      });
      setSelectedLike(null);

      if (action === 'LIKE' && res.matched) {
        onMatched?.({
          matchId: res.matchId,
          name: likeItem.sender.name,
          photoUrl: likeItem.sender.media?.[0]?.url,
        });
      }
    } finally {
      setActing(false);
    }
  };

  // Full-profile view when tapping a card
  if (selectedLike) {
    const sender = selectedLike.sender;
    return (
      <div className="pb-28">
        <header className="sticky top-0 z-20 h-[56px] px-4 bg-[#F7F5F2]/95 border-b border-[#E6E2DC] flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedLike(null)}
            className="w-9 h-9 rounded-full hover:bg-[#EFECE8] flex items-center justify-center text-[#1A1A1A] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>
          <h2 className="text-[20px] font-bold text-[#1A1A1A]">
            {sender.name}, {getAgeFromDob(sender.dob)}
          </h2>
        </header>

        <div className="px-4 pt-4 space-y-4">
          {/* Quoted liked item + opening comment */}
          <div className="p-4 rounded-[14px] bg-[#F4ECF3] border border-[#E6E2DC]">
            <p className="text-[12px] font-semibold text-[#67295F]">
              {selectedLike.likedItem?.itemType === 'PROMPT'
                ? `Liked your prompt: "${selectedLike.likedItem.snapshotText}"`
                : 'Liked your photo'}
            </p>
            {selectedLike.comment && (
              <p className="font-serif text-[19px] text-[#1A1A1A] mt-1">
                &ldquo;{selectedLike.comment}&rdquo;
              </p>
            )}
          </div>

          <ProfileCardView profile={sender} />
        </div>

        {/* Sticky Bottom Decision Bar */}
        <div className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-4 py-3 bg-[#FFFEFD] border-t border-[#E6E2DC] flex items-center gap-3 z-20">
          <button
            type="button"
            disabled={acting}
            onClick={() => handleDecision(selectedLike, 'PASS')}
            className="w-[48px] h-[48px] rounded-full border border-[#E6E2DC] bg-[#FFFEFD] text-[#1A1A1A] flex items-center justify-center cursor-pointer disabled:opacity-50"
            aria-label="Dismiss"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            disabled={acting}
            onClick={() => handleDecision(selectedLike, 'LIKE')}
            className="flex-1 h-[48px] rounded-full bg-[#67295F] hover:bg-[#521F4B] text-[#FFFEFD] text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Heart className="w-4 h-4" strokeWidth={2} />
            <span>Match with {sender.name}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-24">
      <h1 className="font-serif text-[28px] leading-[1.2] text-[#1A1A1A]">Likes You</h1>

      {/* Sort Pills */}
      <div className="flex gap-2 mt-4 mb-5">
        {[
          { key: 'recent', label: 'Recent' },
          { key: 'active', label: 'Last Active' },
        ].map((pill) => (
          <button
            key={pill.key}
            type="button"
            onClick={() => setSortBy(pill.key)}
            className={`px-4 py-1.5 rounded-full text-[13px] font-semibold border transition cursor-pointer ${
              sortBy === pill.key
                ? 'bg-[#1A1A1A] text-[#FFFEFD] border-[#1A1A1A]'
                : 'bg-[#FFFEFD] text-[#484848] border-[#E6E2DC]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[3/4] rounded-[14px] bg-[#EAE6E0] animate-pulse" />
          ))}
        </div>
      )}

      {!loading && likes.length === 0 && (
        <div className="bg-[#FFFEFD] rounded-[14px] border border-[#E6E2DC] p-8 text-center mt-4">
          <p className="font-serif text-[22px] text-[#1A1A1A]">No incoming likes yet</p>
          <p className="text-[14px] text-[#484848] mt-1.5">
            Everyone who likes your profile will appear here unblurred — always free.
          </p>
        </div>
      )}

      {!loading && likes.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {likes.map((item) => {
            const sender = item.sender;
            const age = getAgeFromDob(sender.dob);
            return (
              <button
                key={item._id}
                type="button"
                onClick={() => setSelectedLike(item)}
                className="text-left bg-[#FFFEFD] rounded-[14px] border border-[#E6E2DC] overflow-hidden cursor-pointer hover:border-[#1A1A1A] transition"
              >
                <div className="aspect-[4/5] bg-[#EFECE8]">
                  {sender.media?.[0]?.url && (
                    <img
                      src={sender.media[0].url}
                      alt={sender.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="p-3 space-y-2">
                  <p className="text-[15px] font-bold text-[#1A1A1A] truncate">
                    {sender.name}, {age}
                  </p>
                  <div className="px-2.5 py-1.5 rounded-[10px] bg-[#F4ECF3] text-[12px] text-[#67295F] line-clamp-2">
                    {item.comment
                      ? `"${item.comment}"`
                      : item.likedItem?.itemType === 'PROMPT'
                        ? `Liked: ${item.likedItem.snapshotText}`
                        : 'Liked your photo'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
