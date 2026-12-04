import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ShiftPreset, ShiftType } from '../types/shift';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';
import { validateShiftInput } from '../lib/calculations';

interface PresetModalProps {
  isOpen: boolean;
  presets: ShiftPreset[];
  onClose: () => void;
  onSavePreset: (preset: Omit<ShiftPreset, 'id'> & { id?: string }) => void;
  onDeletePreset: (id: string) => void;
}

export function PresetModal({
  isOpen,
  presets,
  onClose,
  onSavePreset,
  onDeletePreset
}: PresetModalProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('11:30');
  const [endTime, setEndTime] = useState('22:00');
  const [breakMinutes, setBreakMinutes] = useState(30);
  const [type, setType] = useState<ShiftType>('custom');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(undefined);
    setName('');
    setStartTime('11:30');
    setEndTime('22:00');
    setBreakMinutes(30);
    setType('custom');
    setError(null);
  };

  const startEdit = (preset: ShiftPreset) => {
    setEditingId(preset.id);
    setName(preset.name);
    setStartTime(preset.startTime);
    setEndTime(preset.endTime);
    setBreakMinutes(preset.breakMinutes);
    setType(preset.type);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Zadejte název šablony.');
      return;
    }
    const timeErr = validateShiftInput({
      date: '2026-01-01',
      startTime,
      endTime,
      breakMinutes
    });
    if (timeErr) {
      setError(timeErr);
      return;
    }
    onSavePreset({
      id: editingId,
      name: name.trim(),
      startTime,
      endTime,
      breakMinutes,
      type
    });
    resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Správa šablon směn"
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Rychlé šablony směn</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 mb-5">
          {presets.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-800/50"
            >
              <button
                type="button"
                onClick={() => startEdit(p)}
                className="flex-1 text-left min-h-[44px] flex flex-col justify-center"
              >
                <span className="font-semibold text-sm">{p.name}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {p.startTime}–{p.endTime} · pauza {p.breakMinutes} min · {SHIFT_TYPE_META[p.type].label}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePreset(p.id)}
                aria-label={`Smazat šablonu ${p.name}`}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="text-sm font-semibold">
            {editingId ? 'Upravit vybranou šablonu' : 'Přidat novou šablonu'}
          </p>
          <input
            type="text"
            placeholder="Název (např. Standard 11:30–22:00)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
          />
          <div className="grid grid-cols-3 gap-2">
            <label className="text-xs">
              <span className="block text-slate-500 mb-1">Od</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm"
              />
            </label>
            <label className="text-xs">
              <span className="block text-slate-500 mb-1">Do</span>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm"
              />
            </label>
            <label className="text-xs">
              <span className="block text-slate-500 mb-1">Pauza (m)</span>
              <input
                type="number"
                min={0}
                max={720}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {SHIFT_TYPE_LIST.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`min-h-[44px] rounded-xl text-xs font-semibold border ${
                  type === t
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                }`}
              >
                {SHIFT_TYPE_META[t].label}
              </button>
            ))}
          </div>
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[46px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
              >
                Zrušit
              </button>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 text-white font-semibold text-sm"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Uložit šablonu' : 'Přidat šablonu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}