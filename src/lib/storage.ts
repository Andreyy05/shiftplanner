import { AppData, PaySettings, Shift, ShiftPreset } from '../types/shift';
import { calculateShiftPay, formatMinutesToHours, validateShiftInput } from './calculations';

const STORAGE_KEY = 'shift_planner_data_v1';

export const DEFAULT_PRESETS: ShiftPreset[] = [
  {
    id: 'preset-standard',
    name: 'Standard 11:30–22:00',
    startTime: '11:30',
    endTime: '22:00',
    breakMinutes: 0,
    type: 'afternoon'
  },
  {
    id: 'preset-morning',
    name: 'Ranní 06:00–14:30',
    startTime: '06:00',
    endTime: '14:30',
    breakMinutes: 30,
    type: 'morning'
  },
  {
    id: 'preset-afternoon',
    name: 'Odpolední 14:00–22:30',
    startTime: '14:00',
    endTime: '22:30',
    breakMinutes: 30,
    type: 'afternoon'
  },
  {
    id: 'preset-night',
    name: 'Noční 22:00–06:00',
    startTime: '22:00',
    endTime: '06:00',
    breakMinutes: 30,
    type: 'night'
  }
];

export const DEFAULT_PAY_SETTINGS: PaySettings = {
  hourlyRate: 220,
  paidBreak: false,
  taxRatePercent: 15,
  nightSurcharge: { mode: 'percent', value: 10 },
  weekendSurcharge: { mode: 'percent', value: 10 },
  holidaySurcharge: { mode: 'percent', value: 100 }
};

export function createDefaultData(): AppData {
  return {
    version: 1,
    shifts: [],
    presets: DEFAULT_PRESETS,
    adjustments: [],
    settings: {
      theme: 'system',
      pay: DEFAULT_PAY_SETTINGS
    }
  };
}

/**
 * Abstraction over persistence so localStorage can later be replaced by a remote DB.
 */
export interface StorageRepository {
  load(): AppData;
  save(data: AppData): void;
  clear(): void;
}

export class LocalStorageRepository implements StorageRepository {
  load(): AppData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultData();
      const parsed = JSON.parse(raw) as Partial<AppData>;
      return normalizeAppData(parsed);
    } catch {
      return createDefaultData();
    }
  }

  save(data: AppData): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export const storageRepository: StorageRepository = new LocalStorageRepository();

const VALID_SHIFT_TYPES = new Set(['morning', 'afternoon', 'night', 'custom']);

function isValidShift(item: unknown): item is Shift {
  if (!item || typeof item !== 'object') return false;
  const s = item as Partial<Shift>;
  if (typeof s.id !== 'string' || !s.id.trim()) return false;
  if (typeof s.date !== 'string' || typeof s.startTime !== 'string' || typeof s.endTime !== 'string') return false;
  if (typeof s.breakMinutes !== 'number') return false;
  if (typeof s.type !== 'string' || !VALID_SHIFT_TYPES.has(s.type)) return false;
  return validateShiftInput({
    date: s.date,
    startTime: s.startTime,
    endTime: s.endTime,
    breakMinutes: s.breakMinutes
  }) === null;
}

export function normalizeAppData(parsed: Partial<AppData>): AppData {
  const defaults = createDefaultData();
  return {
    version: 1,
    shifts: Array.isArray(parsed.shifts) ? parsed.shifts.filter(isValidShift) : [],
    presets: Array.isArray(parsed.presets) && parsed.presets.length > 0 ? parsed.presets : defaults.presets,
    adjustments: Array.isArray(parsed.adjustments) ? parsed.adjustments : [],
    settings: {
      theme: parsed.settings?.theme ?? defaults.settings.theme,
      pay: {
        ...defaults.settings.pay,
        ...(parsed.settings?.pay ?? {}),
        nightSurcharge: parsed.settings?.pay?.nightSurcharge ?? defaults.settings.pay.nightSurcharge,
        weekendSurcharge: parsed.settings?.pay?.weekendSurcharge ?? defaults.settings.pay.weekendSurcharge,
        holidaySurcharge: parsed.settings?.pay?.holidaySurcharge ?? defaults.settings.pay.holidaySurcharge
      }
    }
  };
}

export function exportDataToJSON(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedJSON(raw: string): AppData {
  const parsed = JSON.parse(raw) as Partial<AppData>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.shifts)) {
    throw new Error('Soubor nemá platný formát Shift Planner JSON.');
  }
  return normalizeAppData(parsed);
}

export function exportMonthToCSV(month: string, shifts: Shift[], pay: PaySettings): string {
  const monthShifts = [...shifts]
    .filter((s) => s.date.startsWith(`${month}-`))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const header = [
    'Datum',
    'Od',
    'Do',
    'Pauza (min)',
    'Typ',
    'Odpracováno',
    'Hrubá mzda (Kč)',
    'Poznámka'
  ].join(';');

  const rows = monthShifts.map((shift) => {
    const breakdown = calculateShiftPay(shift, pay);
    const rawNote = shift.note || '';
    const safeNote = /^[=+\-@\t\r]/.test(rawNote) ? `'${rawNote}` : rawNote;
    const escapedNote = `"${safeNote.replace(/"/g, '""')}"`;
    return [
      shift.date,
      shift.startTime,
      shift.endTime,
      shift.breakMinutes,
      shift.type,
      formatMinutesToHours(breakdown.paidMinutes),
      Math.round(breakdown.totalGross),
      escapedNote
    ].join(';');
  });

  // UTF-8 BOM for Excel Czech characters support
  return '\uFEFF' + [header, ...rows].join('\n');
}