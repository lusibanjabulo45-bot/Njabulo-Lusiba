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
  {id: 'library', label: 'Library', Icon: Library},
  {id: 'premium', label: 'Premium', Icon: Crown},
  {id: 'create', label: 'Create', Icon: PlusCircle},
];

export function BottomNav({activeTab, onSelectTab}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 h-16 border-t border-white/[0.08] bg-[#0A0A0A]/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-full max-w-xl grid-cols-5 items-center px-2">
        {NAV_ITEMS.map(({id, label, Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'font-semibold text-[#D4AF37]' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="siba-gold-gradient absolute top-0 h-[2px] w-8 rounded-full"
                />
              )}
              <Icon className="h-6 w-6 shrink-0" strokeWidth={isActive ? 2 : 1.65} />
              <span className="whitespace-nowrap text-[11px] leading-none tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
