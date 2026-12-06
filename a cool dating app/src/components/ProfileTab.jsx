import { useState } from 'react';
import { LogOut, SlidersHorizontal } from 'lucide-react';
import { authClient } from '../lib/auth-client';
import { disconnectSocket } from '../lib/socket';
import ProfileCardView from './ProfileCardView';
import PreferencesDrawer from './PreferencesDrawer';

export default function ProfileTab({ user, profile, onProfileUpdate }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSignOut = async () => {
    disconnectSocket();
    await authClient.signOut();
  };

  return (
    <div className="pb-24">
      <header className="sticky top-0 z-20 h-[56px] px-4 bg-[#F7F5F2]/95 border-b border-[#E6E2DC] flex items-center justify-between">
        <h1 className="font-serif text-[24px] text-[#1A1A1A]">{profile.name}</h1>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-9 h-9 rounded-full hover:bg-[#EFECE8] flex items-center justify-center text-[#484848] cursor-pointer"
            aria-label="Dating preferences"
          >
            <SlidersHorizontal className="w-5 h-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-9 h-9 rounded-full hover:bg-[#EFECE8] flex items-center justify-center text-[#D45847] cursor-pointer"
            aria-label="Sign out"
          >
            <LogOut className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-4">
        <div className="p-4 rounded-[14px] bg-[#FFFEFD] border border-[#E6E2DC] text-[13px] text-[#484848] space-y-1">
          <p>
            <span className="font-semibold text-[#1A1A1A]">Account:</span> {user.email}
          </p>
          <p className="text-[12px] text-[#7A7A7A] truncate">User ID: {user.id}</p>
        </div>

        <ProfileCardView profile={profile} />
      </div>

      {drawerOpen && (
        <PreferencesDrawer
          profile={profile}
          onClose={() => setDrawerOpen(false)}
          onSaved={(preferences, feedFilters) =>
            onProfileUpdate({ ...profile, preferences, feedFilters })
          }
        />
      )}
    </div>
  );
}
