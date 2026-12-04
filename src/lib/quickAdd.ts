import { Shift, ShiftPreset } from '../types/shift';

export type DuplicateStrategy = 'replace' | 'add';

/** Returns the most used preset based on existing shifts, falling back to the standard/first preset. */
export function getHighlightedPresetId(presets: ShiftPreset[], shifts: Shift[]): string | null {
  if (presets.length === 0) return null;

  const counts = new Map<string, number>();
  for (const s of shifts) {
    const match = presets.find(
      (p) => p.startTime === s.startTime && p.endTime === s.endTime && p.type === s.type
    );
    if (match) {
      counts.set(match.id, (counts.get(match.id) ?? 0) + 1);
    }
  }

  let bestId: string | null = null;
  let bestCount = 0;
  for (const [id, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestId = id;
    }
  }

  if (bestId) return bestId;
  const standard = presets.find((p) => p.id === 'preset-standard');
  return standard?.id ?? presets[0].id;
}

/** Pure helper that applies a preset to one or more dates with duplicate handling. */
export function applyPresetToDates(
  existingShifts: Shift[],
  preset: ShiftPreset,
  dates: string[],
  strategy: DuplicateStrategy,
  idFactory: () => string
): Shift[] {
  const targetSet = new Set(dates);
  const base =
    strategy === 'replace'
      ? existingShifts.filter((s) => !targetSet.has(s.date))
      : [...existingShifts];

  const created: Shift[] = dates.map((date) => ({
    id: idFactory(),
    date,
    startTime: preset.startTime,
    endTime: preset.endTime,
    breakMinutes: preset.breakMinutes,
    type: preset.type,
    note: ''
  }));

  return [...base, ...created];
}