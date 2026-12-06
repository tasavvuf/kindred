import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  MoreHorizontal,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import PreferencesDrawer from './PreferencesDrawer';
import ProfileCardView from './ProfileCardView';
import LikeBottomSheet from './LikeBottomSheet';

export default function DiscoverFeed({
  profile,
  onProfileUpdate,
  onMatched,
}) {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [likeTarget, setLikeTarget] = useState(null); // { itemType, item }
  const [exiting, setExiting] = useState(false);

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
    setExiting(true);
    setTimeout(() => {
      setCandidates((prev) => {
        const next = prev.slice(1);
        if (next.length === 0) {
          fetchFeed();
        }
        return next;
      });
      setExiting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 180);
  };

  const handlePass = async () => {
    if (!currentCandidate || exiting) return;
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
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
    <div className="pb-24">
      {/* Sticky Top Header per DESIGN.md */}
      <header className="sticky top-0 z-20 h-[56px] px-4 bg-[#F7F5F2]/95 border-b border-[#E6E2DC] flex items-center justify-between">
        <div className="flex items-center gap-1.5 min-w-0">
          <h1 className="text-[22px] font-bold text-[#1A1A1A] truncate">
            {currentCandidate ? currentCandidate.name : 'Discover'}
          </h1>
          {currentCandidate && (
            <BadgeCheck className="w-4 h-4 text-[#097270] shrink-0" strokeWidth={2} />
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            title="Undo last pass"
            aria-label="Undo last pass"
            className="w-9 h-9 rounded-full hover:bg-[#EFECE8] flex items-center justify-center text-[#484848] cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title="Dating preferences"
            aria-label="Dating preferences"
            className="w-9 h-9 rounded-full hover:bg-[#EFECE8] flex items-center justify-center text-[#484848] cursor-pointer"
          >
            <SlidersHorizontal className="w-5 h-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            aria-label="More options"
            className="w-9 h-9 rounded-full hover:bg-[#EFECE8] flex items-center justify-center text-[#484848] cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      <div className="px-4 pt-4">
        {error && (
          <div className="mb-4 p-3 rounded-[12px] bg-[#F4ECF3] text-[#D45847] text-[13px]">
            {error}
          </div>
        )}

        {/* Skeleton Loader */}
        {loading && (
          <div className="space-y-[14px]">
            <div className="w-full aspect-[4/5] rounded-[14px] bg-[#EAE6E0] animate-pulse" />
            <div className="w-full h-36 rounded-[14px] bg-[#EAE6E0] animate-pulse" />
            <div className="w-full h-44 rounded-[14px] bg-[#EAE6E0] animate-pulse" />
          </div>
        )}

        {/* Empty State */}
        {!loading && !currentCandidate && (
          <div className="bg-[#FFFEFD] rounded-[14px] border border-[#E6E2DC] p-8 text-center mt-8">
            <h2 className="font-serif text-[26px] text-[#1A1A1A]">
              You&apos;ve seen everyone nearby
            </h2>
            <p className="text-[14px] text-[#484848] mt-2 mb-6">
              Try widening your distance or relaxing a dealbreaker in your preferences.
            </p>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-6 h-[44px] rounded-full bg-[#67295F] hover:bg-[#521F4B] text-[#FFFEFD] text-[14px] font-semibold cursor-pointer"
            >
              Adjust Filters
            </button>
          </div>
        )}

        {/* Active Candidate Profile */}
        {!loading && currentCandidate && (
          <div
            className={`transition-all duration-200 ease-out ${
              exiting ? '-translate-x-6 opacity-0' : 'translate-x-0 opacity-100'
            }`}
          >
            <ProfileCardView
              profile={currentCandidate}
              onLikeItem={(itemType, item) => setLikeTarget({ itemType, item })}
            />
          </div>
        )}
      </div>

      {/* Persistent Floating Pass X Button at bottom-left */}
      {!loading && currentCandidate && (
        <div className="fixed bottom-[80px] left-1/2 -translate-x-1/2 w-full max-w-[430px] pointer-events-none px-4 z-20">
          <button
            type="button"
            onClick={handlePass}
            aria-label="Pass"
            className="pointer-events-auto w-[52px] h-[52px] rounded-full bg-[#FFFEFD] text-[#1A1A1A] border border-[#E6E2DC] shadow-sm hover:bg-[#EFECE8] active:scale-95 flex items-center justify-center transition duration-150 cursor-pointer"
          >
            <X className="w-6 h-6" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {likeTarget && currentCandidate && (
        <LikeBottomSheet
          candidate={currentCandidate}
          itemType={likeTarget.itemType}
          item={likeTarget.item}
          onCancel={() => setLikeTarget(null)}
          onSend={handleSendLike}
        />
      )}

      {drawerOpen && (
        <PreferencesDrawer
          profile={profile}
          onClose={() => setDrawerOpen(false)}
          onSaved={handleSavedPreferences}
        />
      )}
    </div>
  );
}
