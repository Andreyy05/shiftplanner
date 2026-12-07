import { useEffect, useMemo, useState } from 'react';
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek
} from 'date-fns';
import { Shift } from '../types/shift';
import { MonthSwitcher } from './MonthSwitcher';
import { Sheet } from './ios/Sheet';
import { Card } from './ios/Card';
import { Button } from './ios/Button';
import { triggerHaptic } from './ios/haptics';

interface CopyShiftModalProps {
  sourceShift: Shift | null;
  initialMonth: Date;
  onClose: () => void;
  onConfirm: (source: Shift, targetDates: string[]) => void;
}

const WEEKDAYS = ['PO', 'ÚT', 'ST', 'ČT', 'PÁ', 'SO', 'NE'];

export function CopyShiftModal({
  sourceShift,
  initialMonth,
  onClose,
  onConfirm
}: CopyShiftModalProps) {
  const [month, setMonth] = useState(initialMonth);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);

  useEffect(() => {
    setMonth(initialMonth);
    setSelectedDates([]);
  }, [sourceShift, initialMonth]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [month]);

  if (!sourceShift) return null;

  const toggleDate = (dateStr: string) => {
    if (dateStr === sourceShift.date) return;
    triggerHaptic(6);
    setSelectedDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr]
    );
  };

  return (
    <Sheet
      isOpen={Boolean(sourceShift)}
      onClose={onClose}
      title="Kopírovat směnu"
      rightAction={
        <Button
          variant="plain"
          disabled={selectedDates.length === 0}
          onClick={() => {
            onConfirm(sourceShift, selectedDates);
            onClose();
          }}
        >
          Kopírovat ({selectedDates.length})
        </Button>
      }
    >
      <p className="text-ios-subhead text-ios-secondary px-1">
        Směna <strong className="text-ios-label">{sourceShift.startTime}–{sourceShift.endTime}</strong> · vyberte cílové dny v kalendáři.
      </p>

      <MonthSwitcher currentMonth={month} onChangeMonth={setMonth} />

      <Card className="p-3">
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-ios-secondary mb-2">
          {WEEKDAYS.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1.5 justify-items-center">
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
                className={`ios-chrome w-[40px] h-[40px] rounded-full text-ios-subhead font-medium flex items-center justify-center transition-transform active:scale-90 ${
                  !inMonth
                    ? 'opacity-20 cursor-default'
                    : isSource
                    ? 'bg-ios-fill text-ios-secondary cursor-not-allowed'
                    : isSelected
                    ? 'bg-ios-blue text-white font-semibold'
                    : 'text-ios-label hover:bg-ios-fill'
                }`}
              >
                {format(day, 'd')}
              </button>
            );
          })}
        </div>
      </Card>
    </Sheet>
  );
}