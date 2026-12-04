import { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { Copy, Moon, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Shift, ShiftPreset, ShiftType } from '../types/shift';
import {
  doesShiftCrossMidnight,
  formatMinutesToHours,
  getPaidMinutes,
  validateShiftInput
} from '../lib/calculations';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';
import { Sheet } from './ios/Sheet';
import { GroupedList } from './ios/GroupedList';
import { ListRow } from './ios/ListRow';
import { SegmentedControl } from './ios/SegmentedControl';
import { Button } from './ios/Button';

interface ShiftSheetProps {
  isOpen: boolean;
  date: string | null;
  existingShifts: Shift[];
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
  existingShifts,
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
  const [breakMinutes, setBreakMinutes] = useState(30);
  const [type, setType] = useState<ShiftType>('custom');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !date) return;
    setError(null);
    const first = existingShifts[0];
    if (first) {
      setEditingId(first.id);
      setShiftDate(first.date);
      setStartTime(first.startTime);
      setEndTime(first.endTime);
      setBreakMinutes(first.breakMinutes);
      setType(first.type);
      setNote(first.note);
    } else {
      setEditingId(undefined);
      setShiftDate(date);
      const defaultPreset = presets[0];
      if (defaultPreset) {
        setStartTime(defaultPreset.startTime);
        setEndTime(defaultPreset.endTime);
        setBreakMinutes(defaultPreset.breakMinutes);
        setType(defaultPreset.type);
      } else {
        setStartTime('08:00');
        setEndTime('16:30');
        setBreakMinutes(30);
        setType('morning');
      }
      setNote('');
    }
  }, [isOpen, date, existingShifts, presets]);

  if (!isOpen || !date) return null;

  const formattedDate = format(parseISO(date), 'd. MMMM yyyy', { locale: cs });
  const crossesMidnight = doesShiftCrossMidnight(startTime, endTime);
  const previewPaid = getPaidMinutes(startTime, endTime, breakMinutes, paidBreak);

  const applyPreset = (preset: ShiftPreset) => {
    setStartTime(preset.startTime);
    setEndTime(preset.endTime);
    setBreakMinutes(preset.breakMinutes);
    setType(preset.type);
    setError(null);
  };

  const handleSave = () => {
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
              className="ios-chrome min-h-[38px] px-3.5 rounded-full text-ios-footnote font-medium bg-ios-card ios-card-shadow text-ios-label active:scale-95 transition-transform"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </section>

      {/* Time & Date Grouped Form */}
      <GroupedList
        header={formattedDate}
        footer={
          crossesMidnight
            ? `Čistá doba: ${formatMinutesToHours(previewPaid)} · Směna končí následující den.`
            : `Čistá doba směny: ${formatMinutesToHours(previewPaid)}`
        }
      >
        <ListRow
          label="Začátek"
          rightControl={
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-body font-medium text-ios-label text-right"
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
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-body font-medium text-ios-label text-right"
            />
          }
        />
        <ListRow
          label="Datum"
          rightControl={
            <input
              type="date"
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              className="bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-subhead text-ios-label"
            />
          }
        />
        <ListRow
          label="Pauza (min)"
          rightControl={
            <input
              type="number"
              min={0}
              max={720}
              step={5}
              value={breakMinutes}
              onChange={(e) => setBreakMinutes(Number(e.target.value))}
              className="w-20 bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-body text-ios-label text-right font-medium"
            />
          }
        />
      </GroupedList>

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
            placeholder="Např. inventura, pobočka centrum..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={140}
            className="w-full bg-transparent text-ios-body text-ios-label placeholder:text-ios-tertiary focus:outline-none min-h-[32px]"
          />
        </div>
      </GroupedList>

      {error && (
        <div className="rounded-ios-row bg-ios-red/12 px-4 py-3 text-ios-subhead font-medium text-ios-red">
          {error}
        </div>
      )}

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