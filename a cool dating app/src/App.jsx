import { useEffect, useState } from 'react';
import { Compass, Heart, MessageCircle, User } from 'lucide-react';
import { authClient } from './lib/auth-client';
import { apiFetch } from './lib/api';
import { disconnectSocket, getSocket } from './lib/socket';
import AuthScreen from './components/AuthScreen';
import OnboardingWizard from './components/OnboardingWizard';
import DiscoverFeed from './components/DiscoverFeed';
import LikesYouTab from './components/LikesYouTab';
import MatchesTab from './components/MatchesTab';
import ProfileTab from './components/ProfileTab';
import MatchCelebrationModal from './components/MatchCelebrationModal';

export default function App() {
  const { data: session, isPending } = authClient.useSession();
  const [me, setMe] = useState(null);
  const [loadingMe, setLoadingMe] = useState(false);
  const [activeTab, setActiveTab] = useState('discover'); // 'discover' | 'likes' | 'matches' | 'profile'
  const [likesCount, setLikesCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeMatchId, setActiveMatchId] = useState(null);
  const [matchModal, setMatchModal] = useState(null);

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

  // Connect Socket.IO & preload badge counts once onboarding is complete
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

  if (isPending || (session?.user && loadingMe)) {
    return (
      <div className="max-w-[430px] mx-auto min-h-screen bg-[#F7F5F2] border-x border-[#E8E5E0] flex items-center justify-center text-[14px] text-[#7A7A7A]">
        Loading...
      </div>
    );
  }

  if (!session?.user) {
    return <AuthScreen />;
  }

  if (!me?.profile?.onboardingComplete) {
    return (
      <OnboardingWizard
        user={me?.user || session.user}
        onComplete={(profile) => setMe((prev) => ({ ...prev, profile }))}
      />
    );
  }

  const handleGoToChat = (matchId) => {
    setMatchModal(null);
    setActiveMatchId(matchId);
    setActiveTab('matches');
  };

  const navItems = [
    { id: 'discover', icon: Compass, label: 'Discover' },
    { id: 'likes', icon: Heart, label: 'Likes You', badge: likesCount },
    { id: 'matches', icon: MessageCircle, label: 'Matches', badge: unreadCount },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="max-w-[430px] mx-auto min-h-screen bg-[#F7F5F2] border-x border-[#E8E5E0] relative">
      {activeTab === 'discover' && (
        <DiscoverFeed
          profile={me.profile}
          onProfileUpdate={(profile) => setMe((prev) => ({ ...prev, profile }))}
          onMatched={(info) => setMatchModal(info)}
        />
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

      {/* Fixed Bottom Navigation Bar per DESIGN.md (4 monochrome icons, no text labels) */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] h-[64px] bg-[#FFFEFD] border-t border-[#E6E2DC] flex items-center justify-around z-30">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id !== 'matches') setActiveMatchId(null);
              }}
              aria-label={item.label}
              className="relative w-14 h-full flex items-center justify-center cursor-pointer"
            >
              <Icon
                size={22}
                strokeWidth={1.75}
                className={active ? 'text-[#1A1A1A]' : 'text-[#7A7A7A]'}
              />
              {item.badge > 0 && (
                <span className="absolute top-3 right-3 min-w-[16px] h-[16px] px-1 rounded-full bg-[#67295F] text-[#FFFEFD] text-[10px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <MatchCelebrationModal
        matchInfo={matchModal}
        onClose={() => setMatchModal(null)}
        onGoToChat={handleGoToChat}
      />
    </div>
  );
}
