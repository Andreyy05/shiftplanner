import { useEffect, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { Copy, Moon, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Shift, ShiftPreset, ShiftType } from '../types/shift';
import {
  doesShiftCrossMidnight,
  getPaidMinutes,
  validateShiftInput
} from '../lib/calculations';
import { getHighlightedPresetId } from '../lib/quickAdd';
import {
  addMinutesToTime,
  formatDurationCzech,
  loadLastShiftDefaults,
  saveLastShiftDefaults
} from '../lib/uxHelpers';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';
import { Sheet } from './ios/Sheet';
import { GroupedList } from './ios/GroupedList';
import { ListRow } from './ios/ListRow';
import { SegmentedControl } from './ios/SegmentedControl';
import { Button } from './ios/Button';
import { triggerHaptic } from './ios/haptics';

interface ShiftSheetProps {
  isOpen: boolean;
  date: string | null;
  editingShift?: Shift | null;
  allShifts: Shift[];
  presets: ShiftPreset[];
  paidBreak: boolean;
  onClose: () => void;
  onSave: (shift: Omit<Shift, 'id'> & { id?: string }) => void;
  onDelete: (id: string) => void;
  onCopy: (shift: Shift) => void;
  onOpenPresets: () => void;
}

export function ShiftSheet({
  isOpen,
  date,
  editingShift,
  allShifts,
  presets,
  paidBreak,
  onClose,
  onSave,
  onDelete,
  onCopy,
  onOpenPresets
}: ShiftSheetProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [shiftDate, setShiftDate] = useState('');
  const [startTime, setStartTime] = useState('11:30');
  const [endTime, setEndTime] = useState('22:00');
  const [breakMinutes, setBreakMinutes] = useState(0);
  const [type, setType] = useState<ShiftType>('afternoon');
  const [note, setNote] = useState('');
  const [midnightConfirmed, setMidnightConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || !date) return;
    setError(null);

    if (editingShift) {
      setEditingId(editingShift.id);
      setShiftDate(editingShift.date);
      setStartTime(editingShift.startTime);
      setEndTime(editingShift.endTime);
      setBreakMinutes(editingShift.breakMinutes);
      setType(editingShift.type);
      setNote(editingShift.note);
      setMidnightConfirmed(doesShiftCrossMidnight(editingShift.startTime, editingShift.endTime));
    } else {
      setEditingId(undefined);
      setShiftDate(date);
      const bestPresetId = getHighlightedPresetId(presets, allShifts);
      const bestPreset = presets.find((p) => p.id === bestPresetId) ?? presets[0];
      const last = loadLastShiftDefaults();

      if (bestPreset) {
        setStartTime(bestPreset.startTime);
        setEndTime(bestPreset.endTime);
        setBreakMinutes(bestPreset.breakMinutes);
        setType(bestPreset.type);
        setMidnightConfirmed(doesShiftCrossMidnight(bestPreset.startTime, bestPreset.endTime));
      } else if (last) {
        setStartTime(last.startTime);
        setEndTime(last.endTime);
        setBreakMinutes(last.breakMinutes);
        setType(last.type);
        setMidnightConfirmed(doesShiftCrossMidnight(last.startTime, last.endTime));
      }
      setNote('');
    }

    const timer = window.setTimeout(() => {
      startInputRef.current?.focus();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [isOpen, date, editingShift, presets, allShifts]);

  if (!isOpen || !date) return null;

  const formattedDate = format(parseISO(date), 'd. MMMM yyyy', { locale: cs });
  const crossesMidnight = doesShiftCrossMidnight(startTime, endTime);
  const previewPaid = getPaidMinutes(startTime, endTime, breakMinutes, paidBreak);

  const applyPreset = (preset: ShiftPreset) => {
    triggerHaptic(6);
    setStartTime(preset.startTime);
    setEndTime(preset.endTime);
    setBreakMinutes(preset.breakMinutes);
    setType(preset.type);
    setMidnightConfirmed(doesShiftCrossMidnight(preset.startTime, preset.endTime));
    setError(null);
  };

  const handleEndTimeChange = (nextEnd: string) => {
    setEndTime(nextEnd);
    setMidnightConfirmed(false);
    setError(null);
  };

  const handleSave = () => {
    if (crossesMidnight && !midnightConfirmed) {
      setError('Konec je před začátkem. Je to směna přes půlnoc?');
      return;
    }

    const validationError = validateShiftInput({
      date: shiftDate,
      startTime,
      endTime,
      breakMinutes
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    saveLastShiftDefaults({ startTime, endTime, breakMinutes, type });
    onSave({
      id: editingId,
      date: shiftDate,
      startTime,
      endTime,
      breakMinutes,
      type,
      note: note.trim()
    });
    onClose();
  };

  const activeShiftForCopy: Shift | null = editingId
    ? { id: editingId, date: shiftDate, startTime, endTime, breakMinutes, type, note }
    : null;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={editingId ? 'Upravit směnu' : 'Nová směna'}
      rightAction={
        <Button variant="plain" onClick={handleSave}>
          Uložit
        </Button>
      }
    >
      {/* Quick Presets */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-ios-footnote uppercase tracking-wide text-ios-secondary">
            Rychlé šablony
          </span>
          <button
            type="button"
            onClick={onOpenPresets}
            className="inline-flex items-center gap-1 text-ios-footnote font-semibold text-ios-blue min-h-[32px]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
            Upravit
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="ios-chrome min-h-[40px] px-3.5 rounded-full text-ios-footnote font-medium bg-ios-card ios-card-shadow text-ios-label active:scale-95 transition-transform"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </section>

      {/* Time & Date Grouped Form */}
      <GroupedList
        header={formattedDate}
        footer={`Čistá doba: ${formatDurationCzech(previewPaid, crossesMidnight)}`}
      >
        <ListRow
          label="Začátek"
          rightControl={
            <input
              ref={startInputRef}
              type="time"
              value={startTime}
              onChange={(e) => {
                setStartTime(e.target.value);
                setError(null);
              }}
              className="bg-ios-fill rounded-lg px-3 py-2 text-ios-body font-medium text-ios-label text-right min-h-[44px]"
            />
          }
        />
        <ListRow
          label="Konec"
          subtitle={
            crossesMidnight ? (
              <span className="inline-flex items-center gap-1 text-ios-indigo">
                <Moon className="w-3 h-3" strokeWidth={1.75} />
                Přes půlnoc (+1 den)
              </span>
            ) : undefined
          }
          rightControl={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  handleEndTimeChange(addMinutesToTime(endTime, 30));
                }}
                className="min-h-[36px] px-2 rounded-lg bg-ios-blue/12 text-ios-blue text-ios-caption font-semibold active:scale-95"
              >
                +30m
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  handleEndTimeChange(addMinutesToTime(endTime, 60));
                }}
                className="min-h-[36px] px-2 rounded-lg bg-ios-blue/12 text-ios-blue text-ios-caption font-semibold active:scale-95"
              >
                +1h
              </button>
              <input
                type="time"
                value={endTime}
                onChange={(e) => handleEndTimeChange(e.target.value)}
                className="bg-ios-fill rounded-lg px-3 py-2 text-ios-body font-medium text-ios-label text-right min-h-[44px]"
              />
            </div>
          }
        />
        <ListRow
          label="Datum"
          rightControl={
            <input
              type="date"
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              className="bg-ios-fill rounded-lg px-2.5 py-2 text-ios-subhead text-ios-label min-h-[44px]"
            />
          }
        />
        <ListRow
          label="Pauza (min)"
          rightControl={
            <input
              type="number"
              inputMode="numeric"
              enterKeyHint="done"
              min={0}
              max={720}
              step={5}
              value={breakMinutes}
              onChange={(e) => setBreakMinutes(Number(e.target.value))}
              className="w-20 bg-ios-fill rounded-lg px-2.5 py-2 text-ios-body text-ios-label text-right font-medium min-h-[44px]"
            />
          }
        />
      </GroupedList>

      {error && (
        <div className="rounded-ios-card bg-ios-orange/14 px-4 py-3 space-y-2">
          <p className="text-ios-subhead font-medium text-ios-label">{error}</p>
          {crossesMidnight && !midnightConfirmed && (
            <Button
              variant="primary"
              size="md"
              className="w-full"
              onClick={() => {
                setMidnightConfirmed(true);
                setError(null);
              }}
            >
              Ano, je to směna přes půlnoc
            </Button>
          )}
        </div>
      )}

      {/* Shift Type */}
      <section className="space-y-1.5">
        <span className="px-4 text-ios-footnote uppercase tracking-wide text-ios-secondary block">
          Typ směny
        </span>
        <SegmentedControl
          ariaLabel="Typ směny"
          value={type}
          onChange={setType}
          options={SHIFT_TYPE_LIST.map((t) => ({ id: t, label: SHIFT_TYPE_META[t].label }))}
        />
      </section>

      {/* Note */}
      <GroupedList header="Poznámka">
        <div className="px-4 py-2.5 bg-ios-card">
          <input
            type="text"
            enterKeyHint="done"
            placeholder="Např. inventura, pobočka centrum..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={140}
            className="w-full bg-transparent text-ios-body text-ios-label placeholder:text-ios-tertiary focus:outline-none min-h-[32px]"
          />
        </div>
      </GroupedList>

      {/* Actions for existing shift */}
      {editingId && (
        <GroupedList>
          {activeShiftForCopy && (
            <ListRow
              label="Kopírovat na více dní"
              leftIcon={<Copy className="w-5 h-5 text-ios-blue" strokeWidth={1.75} />}
              chevron
              onClick={() => onCopy(activeShiftForCopy)}
            />
          )}
          <ListRow
            label="Smazat směnu"
            destructive
            leftIcon={<Trash2 className="w-5 h-5 text-ios-red" strokeWidth={1.75} />}
            onClick={() => {
              onDelete(editingId);
              onClose();
            }}
          />
        </GroupedList>
      )}
    </Sheet>
  );
}