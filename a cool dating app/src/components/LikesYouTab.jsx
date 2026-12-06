import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Heart, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SPRING_BOUNCY, SPRING_SMOOTH, SPRING_SNAPPY } from '../lib/motion';
import { getAgeFromDob } from '../utils/formatters';
import ProfileCardView from './ProfileCardView';

const SORT_PILLS = [
  { key: 'recent', label: 'Recent' },
  { key: 'nearby', label: 'Nearby' },
  { key: 'active', label: 'Last Active' },
];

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
      let res = null;
      if (action === 'PASS') {
        await apiFetch(`/api/likes-you/${likeItem._id}/dismiss`, {
          method: 'POST',
        });
      } else {
        res = await apiFetch('/api/interactions', {
          method: 'POST',
          body: JSON.stringify({
            targetId: likeItem.sender.userId,
            action: 'LIKE',
            targetItemType: likeItem.targetItemType || 'PROFILE',
          }),
        });
      }

      setLikes((prev) => {
        const next = prev.filter((l) => l._id !== likeItem._id);
        onLikesCountChange?.(next.length);
        return next;
      });
      setSelectedLike(null);

      if (action === 'LIKE' && res?.matched) {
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

  if (selectedLike) {
    const sender = selectedLike.sender;
    return (
      <div className="h-full overflow-y-auto bg-[#F5F4F2]">
        <div className="max-w-[460px] mx-auto pb-28">
          <header className="sticky top-0 z-20 h-[56px] px-4 bg-[#F5F4F2] border-b border-[#EAE7E2] flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              onClick={() => setSelectedLike(null)}
              aria-label="Back to Likes You"
              className="w-10 h-10 rounded-full hover:bg-[#EAE7E2]/60 flex items-center justify-center text-[#1A1A1A] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </motion.button>
            <h2 className="text-[20px] font-bold text-[#1A1A1A]">
              {sender.name}, {getAgeFromDob(sender.dob)}
            </h2>
          </header>

          <div className="px-3.5 pt-4 space-y-3.5">
            <div className="p-4 rounded-[12px] bg-[#F3EDF5] border border-[#EAE7E2]">
              <p className="text-[12px] font-semibold text-[#67295F]">
                {selectedLike.likedItem?.itemType === 'PROMPT'
                  ? `Liked your prompt: "${selectedLike.likedItem.snapshotText}"`
                  : 'Liked your photo'}
              </p>
              {selectedLike.comment && (
                <p className="font-serif text-[20px] font-semibold text-[#1A1A1A] mt-1">
                  &ldquo;{selectedLike.comment}&rdquo;
                </p>
              )}
            </div>

            <ProfileCardView profile={sender} />
          </div>
        </div>

        {/* Sticky Bottom Decision Bar */}
        <div className="sticky bottom-0 left-0 right-0 bg-[#FFFFFF] border-t border-[#EAE7E2] px-4 py-3 z-20">
          <div className="max-w-[460px] mx-auto flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              disabled={acting}
              onClick={() => handleDecision(selectedLike, 'PASS')}
              className="w-[48px] h-[48px] rounded-full border border-[#EAE7E2] bg-[#FFFFFF] text-[#1A1A1A] flex items-center justify-center cursor-pointer disabled:opacity-50"
              aria-label="Dismiss"
            >
              <X className="w-5 h-5" strokeWidth={1.75} />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={SPRING_BOUNCY}
              disabled={acting}
              onClick={() => handleDecision(selectedLike, 'LIKE')}
              className="flex-1 h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Heart className="w-4 h-4" strokeWidth={2} />
              <span>Match with {sender.name}</span>
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-[840px] mx-auto px-4 pt-6 pb-24">
        <div className="flex items-baseline justify-between">
          <h1 className="font-serif text-[30px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#1A1A1A]">
            Likes You
          </h1>
          <span className="text-[13px] font-medium text-[#525252]">
            {likes.length} {likes.length === 1 ? 'person' : 'people'}
          </span>
        </div>

        {/* Sort Pills */}
        <div className="flex gap-2 mt-4 mb-5 overflow-x-auto scrollbar-none">
          {SORT_PILLS.map((pill) => {
            const active = sortBy === pill.key;
            return (
              <motion.button
                key={pill.key}
                type="button"
                whileTap={{ scale: 0.93 }}
                transition={SPRING_SNAPPY}
                onClick={() => setSortBy(pill.key)}
                className={`relative px-4 h-9 rounded-full text-[13px] font-semibold border shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#FFFFFF] border-[#1A1A1A]'
                    : 'bg-[#FFFFFF] text-[#525252] border-[#EAE7E2]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="likesSortPill"
                    transition={SPRING_SMOOTH}
                    className="absolute inset-0 rounded-full bg-[#1A1A1A]"
                  />
                )}
                <span className="relative z-10">{pill.label}</span>
              </motion.button>
            );
          })}
        </div>

        {loading && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] rounded-[12px] bg-[#EAE7E2] animate-pulse"
              />
            ))}
          </div>
        )}

        {!loading && likes.length === 0 && (
          <div className="max-w-[460px] mx-auto bg-[#FFFFFF] rounded-[14px] border border-[#EAE7E2] p-8 text-center mt-4">
            <p className="font-serif text-[24px] font-semibold text-[#1A1A1A]">
              No incoming likes yet
            </p>
            <p className="text-[14px] text-[#525252] mt-2 leading-[1.5]">
              Everyone who likes your photos or prompts appears here unblurred — always free.
            </p>
          </div>
        )}

        {!loading && likes.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {likes.map((item) => {
              const sender = item.sender;
              const age = getAgeFromDob(sender.dob);
              const quoteLabel =
                item.likedItem?.itemType === 'PROMPT'
                  ? item.likedItem.snapshotText
                  : 'Liked your photo';

              return (
                <motion.button
                  key={item._id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setSelectedLike(item)}
                  className="text-left bg-[#FFFFFF] rounded-[12px] border border-[#EAE7E2] overflow-hidden cursor-pointer hover:border-[#1A1A1A] transition-colors flex flex-col"
                >
                  {/* Soft #F3EDF5 Top Strip with exact liked item + comment */}
                  <div className="px-3 py-2.5 bg-[#F3EDF5] border-b border-[#EAE7E2]">
                    <p className="text-[11px] font-semibold text-[#67295F] truncate">
                      {quoteLabel}
                    </p>
                    {item.comment && (
                      <p className="text-[12px] text-[#1A1A1A] line-clamp-1 mt-0.5">
                        &ldquo;{item.comment}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Crisp Unblurred Portrait */}
                  <div className="aspect-[4/5] bg-[#EAE7E2] w-full">
                    {sender.media?.[0]?.url && (
                      <img
                        src={sender.media[0].url}
                        alt={sender.name}
                        className="w-full h-full object-cover block"
                      />
                    )}
                  </div>

                  <div className="p-3">
                    <p className="text-[15px] font-bold text-[#1A1A1A] truncate">
                      {sender.name}, {age}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
