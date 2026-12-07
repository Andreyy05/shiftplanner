import { useEffect, useMemo, useRef, useState } from 'react';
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
import { Moon, Plus, Sparkles } from 'lucide-react';
import { MonthSummary, Shift, ShiftPreset } from '../types/shift';
import {
  doesShiftCrossMidnight,
  formatCZK,
  formatMinutesToHours,
  getPaidMinutes
} from '../lib/calculations';
import { buildDateRange } from '../lib/uxHelpers';
import { isCzechHoliday } from '../lib/holidays';
import { SHIFT_TYPE_META } from '../lib/shiftTypes';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { Card } from '../components/ios/Card';
import { Button } from '../components/ios/Button';
import { GroupedList } from '../components/ios/GroupedList';
import { ListRow } from '../components/ios/ListRow';
import { triggerHaptic } from '../components/ios/haptics';
import { TabId } from '../components/ios/TabBar';

interface CalendarPageProps {
  currentMonth: Date;
  onChangeMonth: (month: Date) => void;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onOpenDayDetail: (dateStr: string) => void;
  onOpenShiftEditor: (dateStr: string) => void;
  onOpenQuickAdd: (rangeDates?: string[]) => void;
  onQuickAddPreset: (preset: ShiftPreset, dateStr: string) => void;
  onNavigateTab: (tab: TabId) => void;
  standardPreset: ShiftPreset | undefined;
  onDeleteShift: (id: string) => void;
  shifts: Shift[];
  summary: MonthSummary;
  paidBreak: boolean;
}

const WEEKDAYS = ['PO', 'ÚT', 'ST', 'ČT', 'PÁ', 'SO', 'NE'];
const SWIPE_HINT_KEY = 'shift_planner_swipe_hint_seen';
const FAB_PULSE_KEY = 'shift_planner_fab_pulse_seen';

export function CalendarPage({
  currentMonth,
  onChangeMonth,
  selectedDate,
  onSelectDate,
  onOpenDayDetail,
  onOpenShiftEditor,
  onOpenQuickAdd,
  onQuickAddPreset,
  onNavigateTab,
  standardPreset,
  onDeleteShift,
  shifts,
  summary,
  paidBreak
}: CalendarPageProps) {
  const [slideDir, setSlideDir] = useState<'left' | 'right' | null>(null);
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);
  const [showSwipeHint, setShowSwipeHint] = useState(() => {
    try {
      return !localStorage.getItem(SWIPE_HINT_KEY);
    } catch {
      return false;
    }
  });
  const [pulseFab, setPulseFab] = useState(() => {
    try {
      return !localStorage.getItem(FAB_PULSE_KEY);
    } catch {
      return false;
    }
  });

  const touchStartRef = useRef<{ x: number; y: number; time: number; date: string | null } | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const rangeModeRef = useRef(false);
  const longPressFiredRef = useRef(false);

  useEffect(() => {
    if (!pulseFab) return;
    const t = window.setTimeout(() => {
      setPulseFab(false);
      try {
        localStorage.setItem(FAB_PULSE_KEY, '1');
      } catch {
        // Ignore
      }
    }, 3200);
    return () => window.clearTimeout(t);
  }, [pulseFab]);

  const dismissSwipeHint = () => {
    if (!showSwipeHint) return;
    setShowSwipeHint(false);
    try {
      localStorage.setItem(SWIPE_HINT_KEY, '1');
    } catch {
      // Ignore
    }
  };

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

  const selectedRange = useMemo(() => {
    if (!rangeStart || !rangeEnd) return [];
    return buildDateRange(rangeStart, rangeEnd);
  }, [rangeStart, rangeEnd]);

  const selectedRangeSet = useMemo(() => new Set(selectedRange), [selectedRange]);

  const selectedDayShifts = shiftsByDate.get(selectedDate) ?? [];
  const selectedDayFormatted = format(parseISO(selectedDate), 'EEEE d. MMMM', { locale: cs });
  const selectedHoliday = isCzechHoliday(selectedDate);

  const changeMonthAnimated = (next: Date, dir: 'left' | 'right') => {
    setSlideDir(dir);
    onChangeMonth(next);
    window.setTimeout(() => setSlideDir(null), 220);
  };

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleGridTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const target = (document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null)?.closest(
      '[data-date]'
    ) as HTMLElement | null;
    const cellDate = target?.dataset.date ?? null;

    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now(), date: cellDate };
    rangeModeRef.current = false;
    longPressFiredRef.current = false;

    clearHoldTimer();
    if (cellDate) {
      holdTimerRef.current = window.setTimeout(() => {
        if (!rangeModeRef.current && standardPreset) {
          longPressFiredRef.current = true;
          triggerHaptic(14);
          onSelectDate(cellDate);
          onQuickAddPreset(standardPreset, cellDate);
        }
      }, 520);
    }
  };

  const handleGridTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    const elapsed = Date.now() - touchStartRef.current.time;

    // If user held >= 180ms and moves across day cells, enter range selection
    if (elapsed >= 180 && touchStartRef.current.date) {
      const el = (document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null)?.closest(
        '[data-date]'
      ) as HTMLElement | null;
      const hoverDate = el?.dataset.date;
      if (hoverDate && hoverDate !== touchStartRef.current.date) {
        clearHoldTimer();
        if (!rangeModeRef.current) {
          rangeModeRef.current = true;
          triggerHaptic(8);
          setRangeStart(touchStartRef.current.date);
        }
        setRangeEnd(hoverDate);
        return;
      }
    }

    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) {
      clearHoldTimer();
    }
  };

  const handleGridTouchEnd = (e: React.TouchEvent) => {
    clearHoldTimer();
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    const wasRange = rangeModeRef.current;
    touchStartRef.current = null;
    rangeModeRef.current = false;

    if (wasRange) return;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      triggerHaptic(6);
      dismissSwipeHint();
      if (dx < 0) {
        changeMonthAnimated(addMonths(currentMonth, 1), 'left');
      } else {
        changeMonthAnimated(subMonths(currentMonth, 1), 'right');
      }
    }
  };

  return (
    <div className="space-y-4">
      <MonthSwitcher
        currentMonth={currentMonth}
        onChangeMonth={(next) =>
          changeMonthAnimated(next, next > currentMonth ? 'left' : 'right')
        }
      />

      {/* Interactive Summary Strip (tap-through to Přehled / Výplata) */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onNavigateTab('overview');
          }}
          className="ios-chrome rounded-ios-row bg-ios-card ios-card-shadow px-3 py-2.5 text-left active:scale-[0.97] transition-transform"
        >
          <p className="text-[11px] font-medium text-ios-secondary">Směn</p>
          <p className="text-ios-headline text-ios-label">{summary.shiftCount}</p>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onNavigateTab('overview');
          }}
          className="ios-chrome rounded-ios-row bg-ios-card ios-card-shadow px-3 py-2.5 text-left active:scale-[0.97] transition-transform"
        >
          <p className="text-[11px] font-medium text-ios-secondary">Hodin</p>
          <p className="text-ios-headline text-ios-label">{summary.totalHours} h</p>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onNavigateTab('pay');
          }}
          className="ios-chrome rounded-ios-row bg-ios-card ios-card-shadow px-3 py-2.5 text-left active:scale-[0.97] transition-transform"
        >
          <p className="text-[11px] font-medium text-ios-secondary">Odhad čisté</p>
          <p className="text-ios-headline text-ios-blue truncate">
            {formatCZK(summary.estimatedNetPay)}
          </p>
        </button>
      </div>

      {/* Apple Calendar Grid */}
      <Card className="p-3 overflow-hidden">
        <div
          onTouchStart={handleGridTouchStart}
          onTouchMove={handleGridTouchMove}
          onTouchEnd={handleGridTouchEnd}
          className={`ios-chrome transition-transform duration-200 ${
            slideDir === 'left'
              ? '-translate-x-2 opacity-80'
              : slideDir === 'right'
              ? 'translate-x-2 opacity-80'
              : 'translate-x-0 opacity-100'
          }`}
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
              const inRange = selectedRangeSet.has(dateStr);
              const isWeekend = idx % 7 >= 5;
              const dayShifts = shiftsByDate.get(dateStr) ?? [];
              const firstShift = dayShifts[0];
              const holiday = isCzechHoliday(dateStr);

              return (
                <button
                  key={dateStr}
                  type="button"
                  data-date={inMonth ? dateStr : undefined}
                  onClick={() => {
                    if (longPressFiredRef.current) {
                      longPressFiredRef.current = false;
                      return;
                    }
                    if (selectedRange.length > 1) {
                      setRangeStart(null);
                      setRangeEnd(null);
                    }
                    triggerHaptic(6);
                    onSelectDate(dateStr);
                    onOpenDayDetail(dateStr);
                  }}
                  className={`flex flex-col items-center justify-start py-0.5 min-w-[44px] min-h-[54px] rounded-xl active:scale-90 transition-transform ${
                    inRange && inMonth ? 'bg-ios-blue/15' : ''
                  }`}
                >
                  <span
                    className={`w-[34px] h-[34px] rounded-full flex items-center justify-center text-ios-subhead transition-colors ${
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

                  {/* Shift indicator: dot + start time */}
                  <div className="flex items-center justify-center gap-0.5 h-[14px] mt-0.5 max-w-full px-0.5">
                    {inMonth && firstShift ? (
                      <span className="inline-flex items-center gap-0.5">
                        <span
                          className="w-[5px] h-[5px] rounded-full shrink-0"
                          style={{ backgroundColor: SHIFT_TYPE_META[firstShift.type].dotColor }}
                        />
                        <span className="text-[9px] leading-none font-semibold text-ios-secondary">
                          {firstShift.startTime}
                        </span>
                        {dayShifts.length > 1 && (
                          <span className="text-[8px] leading-none font-bold text-ios-blue">
                            +{dayShifts.length - 1}
                          </span>
                        )}
                      </span>
                    ) : (
                      inMonth &&
                      holiday && (
                        <span
                          className="w-[4px] h-[4px] rounded-full bg-ios-red/75"
                          title="Státní svátek"
                        />
                      )
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {showSwipeHint && (
          <div className="mt-2 pt-2 ios-hairline-t flex items-center justify-center gap-1.5 text-ios-caption text-ios-secondary">
            <Sparkles className="w-3.5 h-3.5 text-ios-blue" />
            <span>Přejetím změníš měsíc · podržením dne rychle přidáš směnu</span>
          </div>
        )}
      </Card>

      {/* Multi-day drag range action bar */}
      {selectedRange.length > 1 && (
        <Card className="p-3.5 flex items-center justify-between gap-3 border border-ios-blue/30 animate-ios-fade">
          <div className="text-ios-subhead font-semibold text-ios-label">
            Vybráno {selectedRange.length} dnů
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="plain"
              size="md"
              onClick={() => {
                setRangeStart(null);
                setRangeEnd(null);
              }}
            >
              Zrušit
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                const dates = [...selectedRange];
                setRangeStart(null);
                setRangeEnd(null);
                onOpenQuickAdd(dates);
              }}
            >
              Přidat směnu na vybrané dny
            </Button>
          </div>
        </Card>
      )}

      {/* Selected Day Card List */}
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
          <GroupedList footer="Klepnutím na den otevřete detail, přejetím doleva smažete.">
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
                  onClick={() => onOpenDayDetail(selectedDate)}
                  onSwipeDelete={() => onDeleteShift(shift.id)}
                  chevron
                  leftIcon={<span className={`block w-[4px] h-9 rounded-full ${meta.barColor}`} />}
                  label={
                    <span className="flex items-center gap-1.5 font-semibold">
                      {shift.startTime}–{shift.endTime}
                      {overnight && <Moon className="w-3.5 h-3.5 text-ios-indigo" strokeWidth={1.75} />}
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

      {/* Floating Action Button (FAB) */}
      <button
        type="button"
        aria-label="Přidat směnu"
        onClick={() => {
          triggerHaptic(10);
          setPulseFab(false);
          onOpenQuickAdd();
        }}
        style={{
          bottom: 'calc(4.5rem + env(safe-area-inset-bottom))',
          right: 'max(1rem, env(safe-area-inset-right))'
        }}
        className={`ios-chrome fixed z-30 w-[56px] h-[56px] rounded-full bg-ios-blue text-white shadow-[0_6px_20px_rgba(0,122,255,0.35)] flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ios-blue focus-visible:ring-offset-2 ${
          pulseFab ? 'animate-pulse' : ''
        }`}
      >
        <Plus className="w-7 h-7" strokeWidth={2.25} />
      </button>
    </div>
  );
}