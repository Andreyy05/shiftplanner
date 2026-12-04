import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ShiftPreset, ShiftType } from '../types/shift';
import { SHIFT_TYPE_LIST, SHIFT_TYPE_META } from '../lib/shiftTypes';
import { validateShiftInput } from '../lib/calculations';
import { Sheet } from './ios/Sheet';
import { GroupedList } from './ios/GroupedList';
import { ListRow } from './ios/ListRow';
import { SegmentedControl } from './ios/SegmentedControl';
import { Button } from './ios/Button';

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
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Rychlé šablony"
      leftAction={<span />}
      rightAction={
        <Button variant="plain" onClick={onClose}>
          Hotovo
        </Button>
      }
    >
      <GroupedList header="Uložené šablony" footer="Klepnutím upravíte, přejetím doleva smažete.">
        {presets.map((p) => (
          <ListRow
            key={p.id}
            label={p.name}
            subtitle={`${p.startTime}–${p.endTime} · pauza ${p.breakMinutes} min · ${SHIFT_TYPE_META[p.type].label}`}
            chevron
            onClick={() => startEdit(p)}
            onSwipeDelete={() => onDeletePreset(p.id)}
          />
        ))}
      </GroupedList>

      <form onSubmit={handleSubmit} className="space-y-4">
        <GroupedList header={editingId ? 'Upravit šablonu' : 'Nová šablona'}>
          <div className="px-4 py-2.5 bg-ios-card">
            <input
              type="text"
              placeholder="Název (např. Standard 11:30–22:00)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-transparent text-ios-body text-ios-label placeholder:text-ios-tertiary focus:outline-none min-h-[32px]"
            />
          </div>
          <ListRow
            label="Začátek"
            rightControl={
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-body text-ios-label"
              />
            }
          />
          <ListRow
            label="Konec"
            rightControl={
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-body text-ios-label"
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
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Number(e.target.value))}
                className="w-20 bg-ios-fill rounded-lg px-2.5 py-1.5 text-ios-body text-ios-label text-right"
              />
            }
          />
        </GroupedList>

        <SegmentedControl
          ariaLabel="Typ směny šablony"
          value={type}
          onChange={setType}
          options={SHIFT_TYPE_LIST.map((t) => ({ id: t, label: SHIFT_TYPE_META[t].label }))}
        />

        {error && (
          <p className="rounded-ios-row bg-ios-red/12 px-4 py-2.5 text-ios-footnote font-medium text-ios-red">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          {editingId && (
            <Button variant="tinted" onClick={resetForm} className="flex-1">
              Zrušit úpravu
            </Button>
          )}
          <Button type="submit" variant="primary" className="flex-1">
            <Plus className="w-4 h-4" strokeWidth={2} />
            {editingId ? 'Uložit šablonu' : 'Přidat šablonu'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}