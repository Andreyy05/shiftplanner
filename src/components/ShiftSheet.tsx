import { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { Copy, Moon, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { Shift, ShiftPreset, ShiftType } from '../types/shift';
import {
  doesShiftCrossMidnight,
  formatMinutesToHours,
  getPaidMinutes,
  validateShiftInput
} from '../lib/calculations';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';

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

  const formattedDate = format(parseISO(date), 'EEEE d. MMMM yyyy', { locale: cs });
  const crossesMidnight = doesShiftCrossMidnight(startTime, endTime);
  const previewPaid = getPaidMinutes(startTime, endTime, breakMinutes, paidBreak);

  const applyPreset = (preset: ShiftPreset) => {
    setStartTime(preset.startTime);
    setEndTime(preset.endTime);
    setBreakMinutes(preset.breakMinutes);
    setType(preset.type);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Detail směny"
        className="w-full max-w-lg rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-5 pb-7 shadow-2xl animate-slide-up max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-4" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">
              {editingId ? 'Upravit směnu' : 'Nová směna'}
            </p>
            <h2 className="text-lg font-bold capitalize">{formattedDate}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Rychlé šablony
            </span>
            <button
              type="button"
              onClick={onOpenPresets}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 py-1 px-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Upravit šablony
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-blue-400 active:scale-95 transition text-left"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Začátek
              </span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base font-semibold"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Konec
              </span>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base font-semibold"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Čistá doba směny: <strong>{formatMinutesToHours(previewPaid)}</strong>
            </span>
            {crossesMidnight && (
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                <Moon className="w-3.5 h-3.5" />
                Přes půlnoc (+1 den)
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Datum
              </span>
              <input
                type="date"
                value={shiftDate}
                onChange={(e) => setShiftDate(e.target.value)}
                required
                className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Pauza (min)
              </span>
              <input
                type="number"
                min={0}
                max={720}
                step={5}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Number(e.target.value))}
                className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base"
              />
            </label>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Typ směny
            </span>
            <div className="grid grid-cols-4 gap-2">
              {SHIFT_TYPE_LIST.map((t) => {
                const meta = SHIFT_TYPE_META[t];
                const selected = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold border transition ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Poznámka
            </span>
            <input
              type="text"
              placeholder="Např. inventura, pobočka centrum..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={140}
              className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </label>

          {error && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            {editingId && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editingId);
                    onClose();
                  }}
                  aria-label="Smazat směnu"
                  className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 active:scale-95 transition"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                {activeShiftForCopy && (
                  <button
                    type="button"
                    onClick={() => onCopy(activeShiftForCopy)}
                    aria-label="Kopírovat směnu na více dní"
                    className="min-w-[48px] min-h-[48px] px-3 flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm active:scale-95 transition"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Kopírovat</span>
                  </button>
                )}
              </>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-sm active:scale-[0.98] transition"
            >
              {editingId ? 'Uložit změny' : 'Přidat směnu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}