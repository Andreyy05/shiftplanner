import { useMemo, useState } from 'react';
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek
} from 'date-fns';
import { Check, X } from 'lucide-react';
import { Shift } from '../types/shift';
import { MonthSwitcher } from './MonthSwitcher';

interface CopyShiftModalProps {
  sourceShift: Shift | null;
  initialMonth: Date;
  onClose: () => void;
  onConfirm: (source: Shift, targetDates: string[]) => void;
}

const WEEKDAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

export function CopyShiftModal({
  sourceShift,
  initialMonth,
  onClose,
  onConfirm
}: CopyShiftModalProps) {
  const [month, setMonth] = useState(initialMonth);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [month]);

  if (!sourceShift) return null;

  const toggleDate = (dateStr: string) => {
    if (dateStr === sourceShift.date) return;
    setSelectedDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kopírovat směnu na více dní"
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold">Kopírovat směnu</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sourceShift.startTime}–{sourceShift.endTime} · vyberte cílové dny
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-3">
          <MonthSwitcher currentMonth={month} onChangeMonth={setMonth} />
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 mb-1">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 mb-4">
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const inMonth = isSameMonth(day, month);
            const isSource = dateStr === sourceShift.date;
            const isSelected = selectedDates.includes(dateStr);

            return (
              <button
                key={dateStr}
                type="button"
                disabled={!inMonth || isSource}
                onClick={() => toggleDate(dateStr)}
                className={`min-h-[44px] rounded-xl text-sm font-semibold transition ${
                  !inMonth
                    ? 'opacity-25 cursor-default'
                    : isSource
                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                    : isSelected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {format(day, 'd')}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={selectedDates.length === 0}
          onClick={() => {
            onConfirm(sourceShift, selectedDates);
            onClose();
          }}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white disabled:text-slate-500 font-semibold text-base transition"
        >
          <Check className="w-5 h-5" />
          Kopírovat na {selectedDates.length} {selectedDates.length === 1 ? 'den' : selectedDates.length >= 2 && selectedDates.length <= 4 ? 'dny' : 'dní'}
        </button>
      </div>
    </div>
  );
}