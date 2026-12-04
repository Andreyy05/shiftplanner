import { useMemo } from 'react';
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek
} from 'date-fns';
import { Moon } from 'lucide-react';
import { MonthSummary, Shift } from '../types/shift';
import { doesShiftCrossMidnight, formatCZK } from '../lib/calculations';
import { isCzechHoliday } from '../lib/holidays';
import { SHIFT_TYPE_META } from '../lib/shiftTypes';
import { MonthSwitcher } from '../components/MonthSwitcher';

interface CalendarPageProps {
  currentMonth: Date;
  onChangeMonth: (month: Date) => void;
  shifts: Shift[];
  summary: MonthSummary;
  onSelectDay: (dateStr: string) => void;
}

const WEEKDAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

export function CalendarPage({
  currentMonth,
  onChangeMonth,
  shifts,
  summary,
  onSelectDay
}: CalendarPageProps) {
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const shiftsByDate = useMemo(() => {
    const map = new Map<string, Shift[]>();
    for (const s of shifts) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return map;
  }, [shifts]);

  return (
    <div className="space-y-4">
      <MonthSwitcher currentMonth={currentMonth} onChangeMonth={onChangeMonth} />

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Směn</p>
          <p className="text-base font-bold">{summary.shiftCount}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Hodin</p>
          <p className="text-base font-bold">{summary.totalHours} h</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Odhad čisté</p>
          <p className="text-base font-bold text-blue-600 dark:text-blue-400 truncate">
            {formatCZK(summary.estimatedNetPay)}
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 shadow-sm">
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
          {WEEKDAYS.map((day, idx) => (
            <div key={day} className={`py-1 ${idx >= 5 ? 'text-rose-500 dark:text-rose-400' : ''}`}>
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const inMonth = isSameMonth(day, currentMonth);
            const today = isToday(day);
            const dayShifts = shiftsByDate.get(dateStr) ?? [];
            const primaryShift = dayShifts[0];
            const holiday = isCzechHoliday(dateStr);
            const meta = primaryShift ? SHIFT_TYPE_META[primaryShift.type] : null;
            const overnight = primaryShift
              ? doesShiftCrossMidnight(primaryShift.startTime, primaryShift.endTime)
              : false;

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onSelectDay(dateStr)}
                className={`min-h-[64px] rounded-2xl p-1 flex flex-col items-center justify-between border text-left transition active:scale-95 ${
                  !inMonth
                    ? 'opacity-35 border-transparent bg-transparent'
                    : meta
                    ? meta.cellClass
                    : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/30 hover:border-slate-300 dark:hover:border-slate-700'
                } ${today ? 'ring-2 ring-blue-600 dark:ring-blue-400 ring-offset-1 dark:ring-offset-slate-900' : ''}`}
              >
                <div className="w-full flex items-center justify-between px-0.5">
                  <span
                    className={`text-xs font-bold leading-none ${
                      today
                        ? 'text-blue-600 dark:text-blue-400'
                        : holiday
                        ? 'text-rose-600 dark:text-rose-400'
                        : ''
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                  {overnight && <Moon className="w-2.5 h-2.5 text-indigo-500 shrink-0" />}
                  {!overnight && holiday && inMonth && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" title="Státní svátek" />
                  )}
                </div>

                {primaryShift ? (
                  <div className="w-full text-center leading-[1.1] pb-0.5">
                    <div className="text-[10px] font-bold tracking-tight truncate">
                      {primaryShift.startTime}
                    </div>
                    <div className="text-[10px] font-medium opacity-80 truncate">
                      {primaryShift.endTime}
                    </div>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-300 dark:text-slate-700 pb-1">·</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1">
        {(['morning', 'afternoon', 'night', 'custom'] as const).map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${SHIFT_TYPE_META[t].dotClass}`} />
            {SHIFT_TYPE_META[t].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          Svátek
        </span>
      </div>
    </div>
  );
}