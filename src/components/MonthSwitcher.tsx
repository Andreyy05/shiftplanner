import { addMonths, format, isSameMonth, subMonths } from 'date-fns';
import { cs } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthSwitcherProps {
  currentMonth: Date;
  onChangeMonth: (next: Date) => void;
}

export function MonthSwitcher({ currentMonth, onChangeMonth }: MonthSwitcherProps) {
  const isCurrent = isSameMonth(currentMonth, new Date());
  const title = format(currentMonth, 'LLLL yyyy', { locale: cs });
  const capitalizedTitle = title.charAt(0).toUpperCase() + title.slice(1);

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChangeMonth(subMonths(currentMonth, 1))}
          aria-label="Předchozí měsíc"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 active:scale-95 transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold tracking-tight px-2 min-w-[148px] text-center">
          {capitalizedTitle}
        </h1>
        <button
          type="button"
          onClick={() => onChangeMonth(addMonths(currentMonth, 1))}
          aria-label="Následující měsíc"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 active:scale-95 transition"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {!isCurrent && (
        <button
          type="button"
          onClick={() => onChangeMonth(new Date())}
          className="min-h-[44px] px-3.5 rounded-xl text-sm font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 active:scale-95 transition"
        >
          Dnes
        </button>
      )}
    </div>
  );
}