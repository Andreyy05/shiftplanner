import { BarChart3, Calendar, Settings, Wallet } from 'lucide-react';
import { triggerHaptic } from './haptics';

export type TabId = 'calendar' | 'overview' | 'pay' | 'settings';

interface TabBarProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const TABS: Array<{ id: TabId; label: string; icon: typeof Calendar }> = [
  { id: 'calendar', label: 'Kalendář', icon: Calendar },
  { id: 'overview', label: 'Přehled', icon: BarChart3 },
  { id: 'pay', label: 'Výplata', icon: Wallet },
  { id: 'settings', label: 'Nastavení', icon: Settings }
];

export function TabBar({ activeTab, onChange }: TabBarProps) {
  return (
    <div
      className="ios-chrome fixed inset-x-0 z-30 px-4 pointer-events-none"
      style={{
        bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))'
      }}
    >
      <nav
        aria-label="Hlavní navigace"
        className="pointer-events-auto mx-auto max-w-md rounded-[28px] ios-material-tab border border-black/10 dark:border-white/12 shadow-[0_10px_32px_rgba(0,0,0,0.18)] p-1.5 grid grid-cols-4 gap-1"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (!active) {
                  triggerHaptic(6);
                  onChange(id);
                }
              }}
              className={`flex flex-col items-center justify-center gap-[2px] min-h-[48px] rounded-[22px] transition-all duration-200 active:scale-95 ${
                active
                  ? 'bg-ios-blue/14 text-ios-blue'
                  : 'text-ios-secondary hover:text-ios-label'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.1 : 1.75} />
              <span className="text-[10px] leading-[12px] font-semibold tracking-[0.01em]">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}