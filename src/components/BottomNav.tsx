import {Film, Home, Music, Search, User} from 'lucide-react';
import type {NavTab} from '../types/music';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  Icon: typeof Home;
}> = [
  {id: 'home', label: 'Home', Icon: Home},
  {id: 'search', label: 'Search', Icon: Search},
  {id: 'music', label: 'Music', Icon: Music},
  {id: 'videos', label: 'Videos', Icon: Film},
  {id: 'profile', label: 'Profile', Icon: User},
];

export function BottomNav({activeTab, onSelectTab}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 h-16 border-t border-white/10 bg-black pb-safe"
    >
      <div className="mx-auto grid h-full max-w-4xl grid-cols-5 items-center">
        {NAV_ITEMS.map(({id, label, Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-[#F5BE3F]' : 'text-[#8E8E93] hover:text-white/80'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-7 rounded-full bg-[#F5BE3F]"
                />
              )}
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.8} />
              <span className="whitespace-nowrap text-[11px] font-medium tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
