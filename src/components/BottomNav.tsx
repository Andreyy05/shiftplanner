import { BarChart3, CalendarDays, Settings, Wallet } from 'lucide-react';

export type TabId = 'calendar' | 'overview' | 'pay' | 'settings';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const TABS: Array<{ id: TabId; label: string; icon: typeof CalendarDays }> = [
  { id: 'calendar', label: 'Kalendář', icon: CalendarDays },
  { id: 'overview', label: 'Přehled', icon: BarChart3 },
  { id: 'pay', label: 'Výplata', icon: Wallet },
  { id: 'settings', label: 'Nastavení', icon: Settings }
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Hlavní navigace"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md safe-bottom"
    >
      <div className="mx-auto max-w-lg grid grid-cols-4">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex flex-col items-center justify-center min-h-[56px] py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 transition-transform ${active ? 'scale-110' : ''}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}