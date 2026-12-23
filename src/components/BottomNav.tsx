import {Crown, Home, Library, PlusCircle, Search} from 'lucide-react';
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
  {id: 'library', label: 'Your Library', Icon: Library},
  {id: 'premium', label: 'Premium', Icon: Crown},
  {id: 'create', label: 'Create', Icon: PlusCircle},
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
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive ? 'font-bold text-[#FFC107]' : 'text-[#8E8E93] hover:text-white/80'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-7 rounded-full bg-[#FFC107]"
                />
              )}
              <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.3 : 1.75} />
              <span className="whitespace-nowrap text-[10px] tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
