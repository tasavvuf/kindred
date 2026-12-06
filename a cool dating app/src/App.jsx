import { useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { Compass, Heart, MessageCircle, Sparkles, User } from 'lucide-react';
import { authClient } from './lib/auth-client';
import { apiFetch } from './lib/api';
import { disconnectSocket, getSocket } from './lib/socket';
import { SPRING_SMOOTH, SPRING_SNAPPY } from './lib/motion';
import SplashScreen from './components/SplashScreen';
import AuthScreen from './components/AuthScreen';
import OnboardingWizard from './components/OnboardingWizard';
import DiscoverFeed from './components/DiscoverFeed';
import LikesYouTab from './components/LikesYouTab';
import MatchesTab from './components/MatchesTab';
import ProfileTab from './components/ProfileTab';
import MatchCelebrationModal from './components/MatchCelebrationModal';
import MostCompatibleModal, { CuratedStandoutsTab } from './components/MostCompatibleModal';

export default function App() {
  const { data: session, isPending } = authClient.useSession();
  const [me, setMe] = useState(null);
  const [loadingMe, setLoadingMe] = useState(false);
  const [activeTab, setActiveTab] = useState('discover'); // 'discover' | 'curated' | 'likes' | 'matches' | 'profile'
  const [likesCount, setLikesCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeMatchId, setActiveMatchId] = useState(null);
  const [matchModal, setMatchModal] = useState(null);
  const [compatibleModalOpen, setCompatibleModalOpen] = useState(false);
  const [logoErr, setLogoErr] = useState(false);

  useEffect(() => {
    if (!session?.user) {
      setMe(null);
      disconnectSocket();
      return;
    }

    let cancelled = false;
    setLoadingMe(true);

    apiFetch('/api/me')
      .then((data) => {
        if (!cancelled) setMe(data);
      })
      .catch((err) => {
        console.error('Failed to load /api/me:', err);
      })
      .finally(() => {
        if (!cancelled) setLoadingMe(false);
      });

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (!me?.profile?.onboardingComplete) return;

    const socket = getSocket();
    if (!socket.connected) {
      socket.connect();
    }

    apiFetch('/api/likes-you')
      .then((d) => setLikesCount(d.likes?.length || 0))
      .catch(() => {});

    apiFetch('/api/matches')
      .then((d) => {
        const unread = (d.matches || []).reduce((s, m) => s + (m.unreadCount || 0), 0);
        setUnreadCount(unread);
      })
      .catch(() => {});
  }, [me?.profile?.onboardingComplete]);

  const handleGoToChat = (matchId) => {
    setMatchModal(null);
    setActiveMatchId(matchId);
    setActiveTab('matches');
  };

  if (isPending || (session?.user && loadingMe)) {
    return (
      <MotionConfig reducedMotion="user">
        <SplashScreen message="Preparing your matches..." />
      </MotionConfig>
    );
  }

  if (!session?.user) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthScreen />
      </MotionConfig>
    );
  }

  if (!me?.profile?.onboardingComplete) {
    return (
      <MotionConfig reducedMotion="user">
        <OnboardingWizard
          user={me?.user || session.user}
          onComplete={(profile) => setMe((prev) => ({ ...prev, profile }))}
        />
      </MotionConfig>
    );
  }

  const avatarUrl = me.profile.media?.[0]?.url;

  const navItems = [
    { id: 'discover', label: 'Discover', type: 'logo' },
    { id: 'curated', label: 'Standouts', icon: Sparkles },
    { id: 'likes', label: 'Likes You', icon: Heart, badge: likesCount },
    { id: 'matches', label: 'Matches', icon: MessageCircle, badge: unreadCount },
    { id: 'profile', label: 'Profile', type: 'avatar' },
  ];

  const renderTabIcon = (item, active) => {
    if (item.type === 'logo') {
      if (!logoErr) {
        return (
          <img
            src="/assets/logo-monogram.png"
            alt="Discover"
            onError={() => setLogoErr(true)}
            className={`w-6 h-6 object-contain invert mix-blend-screen transition-opacity ${
              active ? 'opacity-100' : 'opacity-60'
            }`}
          />
        );
      }
      return (
        <Compass
          size={22}
          strokeWidth={1.75}
          className={active ? 'text-[#FFFFFF]' : 'text-[#8A8A8A]'}
        />
      );
    }

    if (item.type === 'avatar') {
      return avatarUrl ? (
        <img
          src={avatarUrl}
          alt={me.profile.name}
          className={`w-7 h-7 rounded-full object-cover transition-all ${
            active ? 'ring-2 ring-[#FFFFFF]' : 'opacity-75'
          }`}
        />
      ) : (
        <User
          size={22}
          strokeWidth={1.75}
          className={active ? 'text-[#FFFFFF]' : 'text-[#8A8A8A]'}
        />
      );
    }

    const Icon = item.icon;
    return (
      <Icon
        size={22}
        strokeWidth={1.75}
        className={active ? 'text-[#FFFFFF]' : 'text-[#8A8A8A]'}
      />
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        vaul-drawer-wrapper=""
        className="h-[100dvh] w-full overflow-hidden flex flex-col md:flex-row bg-[#EFECE8]"
      >
        {/* Desktop Left Navigation Rail (solid #1A1A1A) */}
        <aside className="hidden md:flex md:w-[76px] xl:w-[220px] shrink-0 bg-[#1A1A1A] flex-col justify-between py-6 px-3 xl:px-4">
          <div className="space-y-6">
            <div className="px-2 flex items-center gap-3">
              {!logoErr ? (
                <img
                  src="/assets/logo-monogram.png"
                  alt="Kindred"
                  onError={() => setLogoErr(true)}
                  className="w-8 h-8 object-contain invert mix-blend-screen shrink-0"
                />
              ) : (
                <span className="font-serif text-[22px] text-[#FFFFFF]">K</span>
              )}
              <span className="hidden xl:inline font-serif text-[22px] text-[#FFFFFF] tracking-[-0.01em]">
                Kindred
              </span>
            </div>

            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (item.id !== 'matches') setActiveMatchId(null);
                    }}
                    aria-label={item.label}
                    className={`relative w-full h-12 px-3 rounded-[12px] flex items-center justify-center xl:justify-start gap-3 transition-colors cursor-pointer ${
                      active ? 'bg-[#FFFFFF]/12 text-[#FFFFFF]' : 'text-[#8A8A8A] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <div className="relative flex items-center justify-center">
                      {renderTabIcon(item, active)}
                      {item.badge > 0 && (
                        <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#793A6E] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className="hidden xl:inline text-[14px] font-semibold">
                      {item.label}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="activeTabDotDesktop"
                        transition={SPRING_SMOOTH}
                        className="hidden xl:block ml-auto w-1.5 h-1.5 rounded-full bg-[#FFFFFF]"
                      />
                    )}
                  </motion.button>
                );
              })}
            </nav>
          </div>

          <p className="hidden xl:block px-3 text-[11px] text-[#8A8A8A]">
            100% Free &amp; Open Source
          </p>
        </aside>

        {/* Main Viewport Container */}
        <main className="flex-1 h-full overflow-hidden bg-[#F5F4F2] md:bg-[#EFECE8]">
          {activeTab === 'discover' && (
            <DiscoverFeed
              profile={me.profile}
              onProfileUpdate={(profile) => setMe((prev) => ({ ...prev, profile }))}
              onMatched={(info) => setMatchModal(info)}
              onOpenCompatibleModal={() => setCompatibleModalOpen(true)}
            />
          )}

          {activeTab === 'curated' && (
            <div className="h-full overflow-y-auto">
              <CuratedStandoutsTab
                onOpenCompatibleModal={() => setCompatibleModalOpen(true)}
                onOpenDiscover={() => setActiveTab('discover')}
              />
            </div>
          )}

          {activeTab === 'likes' && (
            <LikesYouTab
              onLikesCountChange={setLikesCount}
              onMatched={(info) => setMatchModal(info)}
            />
          )}

          {activeTab === 'matches' && (
            <MatchesTab
              user={me.user}
              activeMatchId={activeMatchId}
              onSelectMatch={setActiveMatchId}
              onUnreadChange={setUnreadCount}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileTab
              user={me.user}
              profile={me.profile}
              onProfileUpdate={(profile) => setMe((prev) => ({ ...prev, profile }))}
            />
          )}
        </main>

        {/* Mobile Fixed Bottom Navigation Bar (solid #1A1A1A, 5 tabs, safe-area inset) */}
        <nav className="md:hidden shrink-0 bg-[#1A1A1A] safe-pb border-t border-[#2A2A2A] z-30">
          <div className="h-[64px] flex items-center justify-around px-2">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id !== 'matches') setActiveMatchId(null);
                  }}
                  aria-label={item.label}
                  className="relative w-14 h-full flex flex-col items-center justify-center cursor-pointer"
                >
                  <div className="relative flex items-center justify-center">
                    {renderTabIcon(item, active)}
                    {item.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#793A6E] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  {active && (
                    <motion.span
                      layoutId="activeTabDot"
                      transition={SPRING_SMOOTH}
                      className="w-1 h-1 rounded-full bg-[#FFFFFF] mt-1"
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </nav>

        <MatchCelebrationModal
          matchInfo={matchModal}
          onClose={() => setMatchModal(null)}
          onGoToChat={handleGoToChat}
        />

        <MostCompatibleModal
          open={compatibleModalOpen}
          onClose={() => setCompatibleModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
