import { useMemo, useRef } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths
} from 'date-fns';
import { cs } from 'date-fns/locale';
import { Moon, Plus } from 'lucide-react';
import { MonthSummary, Shift, ShiftPreset } from '../types/shift';
import {
  doesShiftCrossMidnight,
  formatCZK,
  formatMinutesToHours,
  getPaidMinutes
} from '../lib/calculations';
import { isCzechHoliday } from '../lib/holidays';
import { SHIFT_TYPE_META } from '../lib/shiftTypes';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { Card } from '../components/ios/Card';
import { Button } from '../components/ios/Button';
import { GroupedList } from '../components/ios/GroupedList';
import { ListRow } from '../components/ios/ListRow';
import { triggerHaptic } from '../components/ios/haptics';

interface CalendarPageProps {
  currentMonth: Date;
  onChangeMonth: (month: Date) => void;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onOpenShiftEditor: (dateStr: string) => void;
  onOpenQuickAdd: () => void;
  onQuickAddPreset: (preset: ShiftPreset, dateStr: string) => void;
  standardPreset: ShiftPreset | undefined;
  onDeleteShift: (id: string) => void;
  shifts: Shift[];
  summary: MonthSummary;
  paidBreak: boolean;
}

const WEEKDAYS = ['PO', 'ÚT', 'ST', 'ČT', 'PÁ', 'SO', 'NE'];

export function CalendarPage({
  currentMonth,
  onChangeMonth,
  selectedDate,
  onSelectDate,
  onOpenShiftEditor,
  onOpenQuickAdd,
  onQuickAddPreset,
  standardPreset,
  onDeleteShift,
  shifts,
  summary,
  paidBreak
}: CalendarPageProps) {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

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

  const selectedDayShifts = shiftsByDate.get(selectedDate) ?? [];
  const selectedDayFormatted = format(parseISO(selectedDate), 'EEEE d. MMMM', { locale: cs });
  const selectedHoliday = isCzechHoliday(selectedDate);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      triggerHaptic(6);
      onChangeMonth(dx < 0 ? addMonths(currentMonth, 1) : subMonths(currentMonth, 1));
    }
  };

  return (
    <div className="space-y-4">
      <MonthSwitcher currentMonth={currentMonth} onChangeMonth={onChangeMonth} />

      {/* Apple Calendar Grid */}
      <Card className="p-3">
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="ios-chrome"
        >
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-ios-secondary mb-2">
            {WEEKDAYS.map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 justify-items-center">
            {days.map((day, idx) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const inMonth = isSameMonth(day, currentMonth);
              const today = isToday(day);
              const isSelected = dateStr === selectedDate;
              const isWeekend = idx % 7 >= 5;
              const dayShifts = shiftsByDate.get(dateStr) ?? [];
              const holiday = isCzechHoliday(dateStr);

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    onSelectDate(dateStr);
                  }}
                  className="flex flex-col items-center justify-start py-0.5 min-w-[42px] min-h-[48px] active:scale-90 transition-transform"
                >
                  <span
                    className={`w-[36px] h-[36px] rounded-full flex items-center justify-center text-ios-body transition-colors ${
                      !inMonth
                        ? 'text-ios-tertiary'
                        : today
                        ? 'bg-ios-blue text-white font-semibold'
                        : isSelected
                        ? 'bg-ios-blue/18 text-ios-blue font-semibold'
                        : isWeekend
                        ? 'text-ios-secondary'
                        : 'text-ios-label'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>

                  {/* Shift & Holiday Dots */}
                  <div className="flex items-center justify-center gap-1 h-[8px] mt-0.5">
                    {inMonth &&
                      dayShifts.slice(0, 3).map((s) => (
                        <span
                          key={s.id}
                          className="w-[5px] h-[5px] rounded-full"
                          style={{ backgroundColor: SHIFT_TYPE_META[s.type].dotColor }}
                        />
                      ))}
                    {inMonth && holiday && dayShifts.length === 0 && (
                      <span
                        className="w-[4px] h-[4px] rounded-full bg-ios-red/70"
                        title="Státní svátek"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Selected Day Card List (Apple Calendar day events style) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-ios-headline text-ios-label capitalize">
            {selectedDayFormatted}
          </h3>
          {selectedHoliday && (
            <span className="text-ios-caption font-medium text-ios-red bg-ios-red/12 px-2.5 py-0.5 rounded-full">
              Státní svátek
            </span>
          )}
        </div>

        {selectedDayShifts.length === 0 ? (
          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ios-subhead text-ios-secondary">Žádná směna</span>
              <button
                type="button"
                onClick={() => onOpenShiftEditor(selectedDate)}
                className="text-ios-footnote font-semibold text-ios-blue min-h-[32px] px-1"
              >
                Vlastní směna
              </button>
            </div>
            {standardPreset && (
              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => {
                  triggerHaptic(10);
                  onQuickAddPreset(standardPreset, selectedDate);
                }}
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                Přidat {standardPreset.name}
              </Button>
            )}
          </Card>
        ) : (
          <GroupedList footer="Klepnutím upravíte, přejetím doleva smažete.">
            {selectedDayShifts.map((shift) => {
              const meta = SHIFT_TYPE_META[shift.type];
              const paidMins = getPaidMinutes(
                shift.startTime,
                shift.endTime,
                shift.breakMinutes,
                paidBreak
              );
              const overnight = doesShiftCrossMidnight(shift.startTime, shift.endTime);

              return (
                <ListRow
                  key={shift.id}
                  onClick={() => onOpenShiftEditor(selectedDate)}
                  onSwipeDelete={() => onDeleteShift(shift.id)}
                  chevron
                  leftIcon={
                    <span
                      className={`block w-[4px] h-9 rounded-full ${meta.barColor}`}
                    />
                  }
                  label={
                    <span className="flex items-center gap-1.5 font-semibold">
                      {shift.startTime}–{shift.endTime}
                      {overnight && (
                        <Moon className="w-3.5 h-3.5 text-ios-indigo" strokeWidth={1.75} />
                      )}
                    </span>
                  }
                  subtitle={
                    <span>
                      {meta.label}
                      {shift.note ? ` · ${shift.note}` : ''}
                    </span>
                  }
                  value={formatMinutesToHours(paidMins)}
                />
              );
            })}
          </GroupedList>
        )}
      </section>

      {/* Compact Monthly Strip */}
      <Card className="px-4 py-3 flex items-center justify-between text-ios-footnote">
        <div>
          <span className="text-ios-secondary">Měsíc: </span>
          <strong className="text-ios-label">
            {summary.shiftCount} směn · {summary.totalHours} h
          </strong>
        </div>
        <span className="font-semibold text-ios-blue">{formatCZK(summary.estimatedNetPay)}</span>
      </Card>

      {/* Floating Action Button (FAB) */}
      <button
        type="button"
        aria-label="Přidat směnu"
        onClick={() => {
          triggerHaptic(10);
          onOpenQuickAdd();
        }}
        style={{
          bottom: 'calc(4.5rem + env(safe-area-inset-bottom))',
          right: 'max(1rem, env(safe-area-inset-right))'
        }}
        className="ios-chrome fixed z-30 w-[56px] h-[56px] rounded-full bg-ios-blue text-white shadow-[0_6px_20px_rgba(0,122,255,0.35)] flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ios-blue focus-visible:ring-offset-2"
      >
        <Plus className="w-7 h-7" strokeWidth={2.25} />
      </button>
    </div>
  );
}