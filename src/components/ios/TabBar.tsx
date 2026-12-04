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
    <nav
      aria-label="Hlavní navigace"
      className="ios-chrome fixed bottom-0 inset-x-0 z-30 ios-material-tab ios-hairline-t"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)'
      }}
    >
      <div className="mx-auto max-w-lg grid grid-cols-4 h-[50px]">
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
              className={`flex flex-col items-center justify-center gap-[2px] min-h-[44px] transition-transform active:scale-95 ${
                active ? 'text-ios-blue' : 'text-ios-secondary'
              }`}
            >
              <Icon className="w-[23px] h-[23px]" strokeWidth={active ? 2 : 1.75} />
              <span className="text-[10px] leading-[12px] font-medium tracking-[0.01em]">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}