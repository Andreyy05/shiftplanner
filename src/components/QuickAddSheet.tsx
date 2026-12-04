import { useEffect, useMemo, useState } from 'react';
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek
} from 'date-fns';
import { CalendarPlus, Sparkles } from 'lucide-react';
import { Shift, ShiftPreset } from '../types/shift';
import { DuplicateStrategy, getHighlightedPresetId } from '../lib/quickAdd';
import { SHIFT_TYPE_META } from '../lib/shiftTypes';
import { Sheet } from './ios/Sheet';
import { GroupedList } from './ios/GroupedList';
import { ListRow } from './ios/ListRow';
import { Switch } from './ios/Switch';
import { Button } from './ios/Button';
import { Card } from './ios/Card';
import { triggerHaptic } from './ios/haptics';

interface QuickAddSheetProps {
  isOpen: boolean;
  initialDate: string;
  initialMultiDates?: string[] | null;
  shifts: Shift[];
  presets: ShiftPreset[];
  onClose: () => void;
  onQuickAdd: (preset: ShiftPreset, dates: string[], strategy: DuplicateStrategy) => void;
  onOpenCustom: (date: string) => void;
}

const WEEKDAYS = ['PO', 'ÚT', 'ST', 'ČT', 'PÁ', 'SO', 'NE'];

export function QuickAddSheet({
  isOpen,
  initialDate,
  initialMultiDates,
  shifts,
  presets,
  onClose,
  onQuickAdd,
  onOpenCustom
}: QuickAddSheetProps) {
  const [date, setDate] = useState(initialDate);
  const [multiMode, setMultiMode] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([initialDate]);
  const [pendingDuplicate, setPendingDuplicate] = useState<{
    preset: ShiftPreset;
    dates: string[];
    conflictCount: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDate(initialDate);
    if (initialMultiDates && initialMultiDates.length > 1) {
      setMultiMode(true);
      setSelectedDates(initialMultiDates);
    } else {
      setMultiMode(false);
      setSelectedDates([initialDate]);
    }
    setPendingDuplicate(null);
  }, [isOpen, initialDate, initialMultiDates]);

  const highlightedId = useMemo(
    () => getHighlightedPresetId(presets, shifts),
    [presets, shifts]
  );

  const sortedPresets = useMemo(() => {
    return [...presets].sort((a, b) => {
      if (a.id === highlightedId) return -1;
      if (b.id === highlightedId) return 1;
      return 0;
    });
  }, [presets, highlightedId]);

  const miniMonth = useMemo(() => parseISO(date || initialDate), [date, initialDate]);
  const miniDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(miniMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(miniMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [miniMonth]);

  const existingDatesSet = useMemo(() => new Set(shifts.map((s) => s.date)), [shifts]);

  const toggleMultiDate = (d: string) => {
    triggerHaptic(6);
    setSelectedDates((prev) =>
      prev.includes(d) ? prev.filter((item) => item !== d) : [...prev, d]
    );
  };

  const handlePresetTap = (preset: ShiftPreset) => {
    triggerHaptic(10);
    const targetDates = multiMode ? selectedDates : [date];
    if (targetDates.length === 0) return;

    const conflicts = targetDates.filter((d) => existingDatesSet.has(d));
    if (conflicts.length > 0) {
      setPendingDuplicate({ preset, dates: targetDates, conflictCount: conflicts.length });
      return;
    }

    onQuickAdd(preset, targetDates, 'add');
    onClose();
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Rychlé přidání"
      initialDetent="medium"
      rightAction={
        <Button
          variant="plain"
          onClick={() => {
            onClose();
            onOpenCustom(date);
          }}
        >
          Vlastní
        </Button>
      }
    >
      <GroupedList>
        {!multiMode && (
          <ListRow
            label="Datum"
            rightControl={
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-subhead text-ios-label"
              />
            }
          />
        )}
        <ListRow
          label="Vybrat více dnů"
          subtitle={
            multiMode
              ? `Vybráno: ${selectedDates.length}`
              : 'Přidat šablonu na více dnů najednou'
          }
          rightControl={
            <Switch
              checked={multiMode}
              onChange={(next) => {
                setMultiMode(next);
                if (next && selectedDates.length === 0) {
                  setSelectedDates([date]);
                }
              }}
              ariaLabel="Vybrat více dnů"
            />
          }
        />
      </GroupedList>

      {multiMode && (
        <Card className="p-3">
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-ios-secondary mb-1.5">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1 justify-items-center">
            {miniDays.map((day) => {
              const dStr = format(day, 'yyyy-MM-dd');
              const inMonth = isSameMonth(day, miniMonth);
              const selected = selectedDates.includes(dStr);
              const hasShift = existingDatesSet.has(dStr);
              return (
                <button
                  key={dStr}
                  type="button"
                  disabled={!inMonth}
                  onClick={() => toggleMultiDate(dStr)}
                  className={`ios-chrome relative w-[36px] h-[36px] rounded-full text-ios-footnote font-medium flex items-center justify-center transition-transform active:scale-90 ${
                    !inMonth
                      ? 'opacity-20'
                      : selected
                      ? 'bg-ios-blue text-white font-semibold'
                      : 'text-ios-label hover:bg-ios-fill'
                  }`}
                >
                  {format(day, 'd')}
                  {inMonth && hasShift && !selected && (
                    <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-ios-orange" />
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {pendingDuplicate && (
        <Card className="p-4 space-y-3 border border-ios-orange/40">
          <p className="text-ios-subhead font-semibold text-ios-label">
            {pendingDuplicate.conflictCount === 1
              ? 'Na vybraném dni už směna existuje.'
              : `Na ${pendingDuplicate.conflictCount} vybraných dnech už směna existuje.`}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                onQuickAdd(pendingDuplicate.preset, pendingDuplicate.dates, 'replace');
                setPendingDuplicate(null);
                onClose();
              }}
            >
              Nahradit
            </Button>
            <Button
              variant="tinted"
              size="md"
              onClick={() => {
                onQuickAdd(pendingDuplicate.preset, pendingDuplicate.dates, 'add');
                setPendingDuplicate(null);
                onClose();
              }}
            >
              Přidat další
            </Button>
          </div>
          <Button
            variant="plain"
            size="md"
            className="w-full"
            onClick={() => setPendingDuplicate(null)}
          >
            Zrušit
          </Button>
        </Card>
      )}

      <section className="space-y-2">
        <span className="px-4 text-ios-footnote uppercase tracking-wide text-ios-secondary block">
          Jedním klepnutím přidat
        </span>
        <div className="space-y-2">
          {sortedPresets.map((preset) => {
            const isHighlighted = preset.id === highlightedId;
            const meta = SHIFT_TYPE_META[preset.type];
            return (
              <button
                key={preset.id}
                type="button"
                disabled={multiMode && selectedDates.length === 0}
                onClick={() => handlePresetTap(preset)}
                className={`ios-chrome w-full min-h-[56px] rounded-ios-card px-4 py-3 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.97] disabled:opacity-40 ${
                  isHighlighted
                    ? 'bg-ios-blue text-white shadow-sm'
                    : 'bg-ios-card ios-card-shadow text-ios-label'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-ios-headline">
                    {isHighlighted && <Sparkles className="w-4 h-4 shrink-0" strokeWidth={2} />}
                    <span className="truncate">{preset.name}</span>
                  </div>
                  <p
                    className={`text-ios-footnote ${
                      isHighlighted ? 'text-white/80' : 'text-ios-secondary'
                    }`}
                  >
                    {meta.label} · pauza {preset.breakMinutes} min
                  </p>
                </div>
                <span
                  className={`text-ios-subhead font-semibold shrink-0 ${
                    isHighlighted ? 'text-white' : 'text-ios-blue'
                  }`}
                >
                  Přidat
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <Button
        variant="tinted"
        className="w-full"
        onClick={() => {
          onClose();
          onOpenCustom(date);
        }}
      >
        <CalendarPlus className="w-4 h-4" strokeWidth={2} />
        Vlastní směna
      </Button>
    </Sheet>
  );
}