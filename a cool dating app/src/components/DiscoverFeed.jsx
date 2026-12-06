import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck,
  Compass,
  Flag,
  MoreHorizontal,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SPRING_SMOOTH, SPRING_SNAPPY } from '../lib/motion';
import PreferencesDrawer from './PreferencesDrawer';
import ProfileCardView from './ProfileCardView';
import LikeBottomSheet from './LikeBottomSheet';
import VaulSheet from './VaulSheet';

const QUICK_CHIPS = [
  { id: 'compatible', label: 'Compatible' },
  { id: 'activeToday', label: 'Active today' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'newHere', label: 'New here' },
  { id: 'longTerm', label: 'Long-term' },
];

export default function DiscoverFeed({
  profile,
  onProfileUpdate,
  onMatched,
  onOpenCompatibleModal,
}) {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeChip, setActiveChip] = useState('compatible');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [likeTarget, setLikeTarget] = useState(null);
  const [emptyImgErr, setEmptyImgErr] = useState(false);
  const scrollRef = useRef(null);

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/feed/discover');
      setCandidates(data.profiles || []);
    } catch (err) {
      setError(err.message || 'Could not load feed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  const currentCandidate = candidates[0] || null;

  const advanceToNext = () => {
    setCandidates((prev) => {
      const next = prev.slice(1);
      if (next.length === 0) {
        fetchFeed();
      }
      return next;
    });
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChipClick = async (chipId) => {
    setActiveChip(chipId);
    const nextFeedFilters = {
      newHere: chipId === 'newHere',
      activeToday: chipId === 'activeToday',
    };

    const nextPrefs = {
      ...(profile.preferences || {}),
      ...(chipId === 'nearby'
        ? {
            maxDistanceKm: 25,
            dealbreakers: { ...(profile.preferences?.dealbreakers || {}), distance: true },
          }
        : {}),
      ...(chipId === 'longTerm'
        ? {
            datingIntentions: ['LONG_TERM', 'LONG_TERM_OPEN'],
            dealbreakers: {
              ...(profile.preferences?.dealbreakers || {}),
              datingIntention: true,
            },
          }
        : {}),
    };

    try {
      const data = await apiFetch('/api/profile/preferences', {
        method: 'PUT',
        body: JSON.stringify({ preferences: nextPrefs, feedFilters: nextFeedFilters }),
      });
      onProfileUpdate({
        ...profile,
        preferences: data.preferences,
        feedFilters: data.feedFilters,
      });
      fetchFeed();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePass = async () => {
    if (!currentCandidate) return;
    try {
      await apiFetch('/api/interactions', {
        method: 'POST',
        body: JSON.stringify({
          targetId: currentCandidate.userId,
          action: 'PASS',
        }),
      });
      advanceToNext();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUndo = async () => {
    try {
      const data = await apiFetch('/api/interactions/undo', { method: 'DELETE' });
      if (data.profile) {
        setCandidates((prev) => [data.profile, ...prev]);
        scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendLike = async (comment) => {
    if (!currentCandidate || !likeTarget) return;
    const { itemType, item } = likeTarget;

    const result = await apiFetch('/api/interactions', {
      method: 'POST',
      body: JSON.stringify({
        targetId: currentCandidate.userId,
        action: 'LIKE',
        targetItemType: itemType,
        targetItemId: item._id,
        comment,
      }),
    });

    const likedProfile = currentCandidate;
    setLikeTarget(null);
    advanceToNext();

    if (result.matched) {
      onMatched?.({
        matchId: result.matchId,
        name: likedProfile.name,
        photoUrl: likedProfile.media?.[0]?.url,
      });
    }
  };

  const handleSavedPreferences = (preferences, feedFilters) => {
    onProfileUpdate({ ...profile, preferences, feedFilters });
    fetchFeed();
  };

  return (
    <div className="relative h-full w-full flex flex-col">
      {/* Scrollable Inner Container inside h-[100dvh] shell */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden"
      >
        <div className="max-w-[460px] mx-auto">
          {/* Sticky Top Filter Row */}
          <div className="sticky top-0 z-20 bg-[#F5F4F2] border-b border-[#EAE7E2]">
            <div className="px-3.5 pt-3 pb-2.5 flex items-center gap-2 overflow-x-auto scrollbar-none">
              <motion.button
                type="button"
                whileTap={{ scale: 0.93 }}
                transition={SPRING_SNAPPY}
                onClick={() => setDrawerOpen(true)}
                aria-label="Open free filters and dealbreakers"
                className="w-10 h-10 rounded-full bg-[#FFFFFF] border border-[#E8E5E0] flex items-center justify-center text-[#1A1A1A] shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
              </motion.button>

              {QUICK_CHIPS.map((chip) => {
                const active = activeChip === chip.id;
                return (
                  <motion.button
                    key={chip.id}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => handleChipClick(chip.id)}
                    className={`relative px-3.5 h-10 rounded-full text-[13px] font-semibold shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'text-[#FFFFFF] border-[#1A1A1A]'
                        : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E8E5E0]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeFilterPill"
                        transition={SPRING_SMOOTH}
                        className="absolute inset-0 rounded-full bg-[#1A1A1A]"
                      />
                    )}
                    <span className="relative z-10">{chip.label}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Candidate Sub-Header */}
            {currentCandidate && !loading && (
              <div className="px-4 pb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="text-[24px] font-bold tracking-[-0.015em] text-[#1A1A1A] truncate">
                    {currentCandidate.name}
                  </h1>
                  <BadgeCheck className="w-4 h-4 text-[#0E625E] shrink-0" strokeWidth={2} />
                </div>

                <div className="flex items-center gap-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    transition={SPRING_SNAPPY}
                    onClick={handleUndo}
                    title="Undo last pass (free)"
                    aria-label="Undo last pass"
                    className="w-10 h-10 rounded-full hover:bg-[#EAE7E2]/60 flex items-center justify-center text-[#525252] cursor-pointer"
                  >
                    <Undo2 className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => setMoreOpen(true)}
                    aria-label="More options"
                    className="w-10 h-10 rounded-full hover:bg-[#EAE7E2]/60 flex items-center justify-center text-[#525252] cursor-pointer"
                  >
                    <MoreHorizontal className="w-5 h-5" strokeWidth={1.75} />
                  </motion.button>
                </div>
              </div>
            )}
          </div>

          <div className="px-3.5 pt-3.5 pb-28">
            {error && (
              <div className="mb-3.5 p-3 rounded-[12px] bg-[#F3EDF5] text-[#D45847] text-[13px]">
                {error}
              </div>
            )}

            {/* Skeleton Loader */}
            {loading && (
              <div className="space-y-3.5">
                <div className="w-full aspect-[4/5] rounded-[12px] bg-[#EAE7E2] animate-pulse" />
                <div className="w-full h-36 rounded-[12px] bg-[#EAE7E2] animate-pulse" />
                <div className="w-full h-44 rounded-[12px] bg-[#EAE7E2] animate-pulse" />
              </div>
            )}

            {/* Empty State with illus-empty-feed.png */}
            {!loading && !currentCandidate && (
              <div className="bg-[#FFFFFF] rounded-[16px] border border-[#EAE7E2] p-8 text-center mt-4">
                <div className="h-44 flex items-center justify-center mb-3">
                  {!emptyImgErr ? (
                    <img
                      src="/assets/illus-empty-feed.png"
                      alt="Two coffee cups on a quiet table"
                      onError={() => setEmptyImgErr(true)}
                      className="max-h-40 w-auto object-contain mix-blend-multiply"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#F5F4F2] flex items-center justify-center text-[#525252]">
                      <Compass className="w-7 h-7" strokeWidth={1.75} />
                    </div>
                  )}
                </div>
                <h2 className="font-serif text-[26px] font-semibold text-[#1A1A1A]">
                  You&apos;ve seen everyone nearby
                </h2>
                <p className="text-[14px] text-[#525252] mt-2 mb-6 leading-[1.5]">
                  Widen your distance or relax a dealbreaker — every filter is 100% free.
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setDrawerOpen(true)}
                  className="px-7 h-[46px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold cursor-pointer"
                >
                  Adjust Filters
                </motion.button>
              </div>
            )}

            {/* Vertical Scrolling Profile Card with Elastic Transitions */}
            {!loading && (
              <AnimatePresence mode="wait">
                {currentCandidate && (
                  <motion.div
                    key={currentCandidate.userId}
                    initial={{ y: 22, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ x: -55, opacity: 0, scale: 0.97 }}
                    transition={SPRING_SMOOTH}
                  >
                    <ProfileCardView
                      profile={currentCandidate}
                      onLikeItem={(itemType, item) => setLikeTarget({ itemType, item })}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>

      {/* Persistent Floating Pass (X) Button */}
      {!loading && currentCandidate && (
        <div className="pointer-events-none absolute bottom-5 md:bottom-6 left-1/2 -translate-x-1/2 w-full max-w-[460px] px-4 z-20">
          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={handlePass}
            aria-label="Pass on profile"
            className="pointer-events-auto w-[54px] h-[54px] rounded-full bg-[#FFFFFF] text-[#1A1A1A] border border-[#EAE7E2] shadow-[0_4px_18px_rgba(0,0,0,0.12)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" strokeWidth={1.75} />
          </motion.button>
        </div>
      )}

      <LikeBottomSheet
        candidate={currentCandidate}
        itemType={likeTarget?.itemType}
        item={likeTarget?.item}
        onCancel={() => setLikeTarget(null)}
        onSend={handleSendLike}
      />

      {drawerOpen && (
        <PreferencesDrawer
          open={drawerOpen}
          profile={profile}
          onClose={() => setDrawerOpen(false)}
          onSaved={handleSavedPreferences}
        />
      )}

      {/* Discover More Action Sheet (Vaul) */}
      <VaulSheet
        open={moreOpen}
        onOpenChange={setMoreOpen}
        title="Profile actions"
        description="Additional profile options"
      >
        <div className="px-5 pb-6 pt-2 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              onOpenCompatibleModal?.();
            }}
            className="w-full py-3.5 px-3 rounded-[12px] hover:bg-[#F5F4F2] flex items-center gap-3 text-[15px] font-medium text-[#1A1A1A] cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#67295F]" strokeWidth={1.75} />
            <span>How Compatibility Works</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              handlePass();
            }}
            className="w-full py-3.5 px-3 rounded-[12px] hover:bg-[#F5F4F2] flex items-center gap-3 text-[15px] font-medium text-[#1A1A1A] cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-[#525252]" strokeWidth={1.75} />
            <span>Hide {currentCandidate?.name}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              handlePass();
            }}
            className="w-full py-3.5 px-3 rounded-[12px] hover:bg-[#F5F4F2] flex items-center gap-3 text-[15px] font-medium text-[#D45847] cursor-pointer"
          >
            <Flag className="w-4 h-4 text-[#D45847]" strokeWidth={1.75} />
            <span>Report profile</span>
          </button>
        </div>
      </VaulSheet>
    </div>
  );
}
