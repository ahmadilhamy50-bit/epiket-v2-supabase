import { memo } from 'react';
import { TABS } from '../lib/constants';

const BottomNav = memo(({ activeTab, setActiveTab, profile, unreadNotifCount = 0 }) => {
  const canInput =
    !profile?.is_kepsek ||
    profile?.is_walas ||
    profile?.is_gw ||
    profile?.is_kesiswaan ||
    profile?.is_admin;

  const canBina =
    profile?.is_walas ||
    profile?.is_gw ||
    profile?.is_kesiswaan ||
    profile?.is_kepsek ||
    profile?.is_admin;

  const visibleTabs = TABS.filter((item) => {
    if (item.id === 'piket' && !canInput) {
      return false;
    }
    if (item.id === 'bina' && !canBina) {
      return false;
    }
    if (item.id === 'settings' && !profile?.is_admin) {
      return false;
    }
    return true;
  });

  return (
    <div className="fixed bottom-6 left-0 right-0 px-4 z-[60] max-w-md mx-auto print:hidden">
      <nav className="bg-sky-950 rounded-[2.2rem] shadow-2xl flex items-center justify-around px-2 py-3 border border-white/10">
        {visibleTabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`relative flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-300 ${
              activeTab === item.id
                ? 'bg-yellow-400 text-sky-950 shadow-lg shadow-yellow-400/20'
                : 'text-sky-200/50 hover:text-sky-100'
            }`}
            aria-label={item.label}
          >
            <div className="relative">
              <item.Icon size={24} strokeWidth={2.5} />
              {item.id === 'bina' && unreadNotifCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-sky-950">
                  {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                </span>
              )}
            </div>
            {activeTab === item.id && (
              <span className="text-[10px] font-black uppercase tracking-wider animate-in">
                {item.label}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
});

BottomNav.displayName = 'BottomNav';
export default BottomNav;