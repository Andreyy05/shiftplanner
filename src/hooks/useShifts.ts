import { applyPresetToDates, DuplicateStrategy } from '../lib/quickAdd';
import { useCallback, useEffect, useState } from 'react';
import {
  Adjustment,
  AppData,
  AppSettings,
  PaySettings,
  Shift,
  ShiftPreset,
  ThemeMode
} from '../types/shift';
import {
  createDefaultData,
  exportDataToJSON,
  exportMonthToCSV,
  parseImportedJSON,
  storageRepository
} from '../lib/storage';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useShifts() {
  const [data, setData] = useState<AppData>(() => storageRepository.load());

  useEffect(() => {
    storageRepository.save(data);
  }, [data]);

  // Apply theme to <html> element
  useEffect(() => {
    const applyTheme = (mode: ThemeMode) => {
      const root = document.documentElement;
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme(data.settings.theme);

    if (data.settings.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => applyTheme('system');
      media.addEventListener('change', handler);
      return () => media.removeEventListener('change', handler);
    }
  }, [data.settings.theme]);

  const upsertShift = useCallback((shiftInput: Omit<Shift, 'id'> & { id?: string }): Shift[] => {
    let snapshot: Shift[] = [];
    setData((prev) => {
      snapshot = prev.shifts;
      const id = shiftInput.id ?? generateId();
      const nextShift: Shift = { ...shiftInput, id };
      const exists = prev.shifts.some((s) => s.id === id);
      const shifts = exists
        ? prev.shifts.map((s) => (s.id === id ? nextShift : s))
        : [...prev.shifts, nextShift];
      return { ...prev, shifts };
    });
    return snapshot;
  }, []);

  const deleteShift = useCallback((id: string): Shift[] => {
    let snapshot: Shift[] = [];
    setData((prev) => {
      snapshot = prev.shifts;
      return {
        ...prev,
        shifts: prev.shifts.filter((s) => s.id !== id)
      };
    });
    return snapshot;
  }, []);

  const copyShiftToDates = useCallback((source: Shift, targetDates: string[]) => {
    if (targetDates.length === 0) return;
    setData((prev) => {
      const targetSet = new Set(targetDates);
      // Replace existing shifts on selected target dates only if user explicitly copies onto them,
      // or keep existing shifts and add? Let's add only if that date doesn't already have an identical shift,
      // and allow multiple shifts or clean copy. Replacing existing shift on target date avoids accidental duplicates.
      const remaining = prev.shifts.filter((s) => !targetSet.has(s.date));
      const copied: Shift[] = targetDates.map((date) => ({
        id: generateId(),
        date,
        startTime: source.startTime,
        endTime: source.endTime,
        breakMinutes: source.breakMinutes,
        type: source.type,
        note: source.note
      }));
      return { ...prev, shifts: [...remaining, ...copied] };
    });
  }, []);

  const quickAddPreset = useCallback(
    (preset: ShiftPreset, dates: string[], strategy: DuplicateStrategy = 'replace'): Shift[] => {
      let snapshot: Shift[] = [];
      setData((prev) => {
        snapshot = prev.shifts;
        return {
          ...prev,
          shifts: applyPresetToDates(prev.shifts, preset, dates, strategy, generateId)
        };
      });
      return snapshot;
    },
    []
  );

  const restoreShifts = useCallback((previousShifts: Shift[]) => {
    setData((prev) => ({
      ...prev,
      shifts: previousShifts
    }));
  }, []);

  const upsertPreset = useCallback((presetInput: Omit<ShiftPreset, 'id'> & { id?: string }) => {
    setData((prev) => {
      const id = presetInput.id ?? generateId();
      const nextPreset: ShiftPreset = { ...presetInput, id };
      const exists = prev.presets.some((p) => p.id === id);
      const presets = exists
        ? prev.presets.map((p) => (p.id === id ? nextPreset : p))
        : [...prev.presets, nextPreset];
      return { ...prev, presets };
    });
  }, []);

  const deletePreset = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      presets: prev.presets.filter((p) => p.id !== id)
    }));
  }, []);

  const addAdjustment = useCallback((adj: Omit<Adjustment, 'id' | 'createdAt'>) => {
    setData((prev) => ({
      ...prev,
      adjustments: [
        ...prev.adjustments,
        {
          ...adj,
          id: generateId(),
          createdAt: new Date().toISOString()
        }
      ]
    }));
  }, []);

  const deleteAdjustment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      adjustments: prev.adjustments.filter((a) => a.id !== id)
    }));
  }, []);

  const updatePaySettings = useCallback((payPatch: Partial<PaySettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        pay: { ...prev.settings.pay, ...payPatch }
      }
    }));
  }, []);

  const updateSettings = useCallback((settingsPatch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...settingsPatch }
    }));
  }, []);

  const exportJSON = useCallback(() => exportDataToJSON(data), [data]);

  const importJSON = useCallback((raw: string) => {
    const imported = parseImportedJSON(raw);
    setData(imported);
  }, []);

  const exportMonthCSV = useCallback(
    (month: string) => exportMonthToCSV(month, data.shifts, data.settings.pay),
    [data.shifts, data.settings.pay]
  );

  const clearAllData = useCallback(() => {
    storageRepository.clear();
    setData(createDefaultData());
  }, []);

  return {
    shifts: data.shifts,
    presets: data.presets,
    adjustments: data.adjustments,
    settings: data.settings,
    upsertShift,
    deleteShift,
    copyShiftToDates,
    quickAddPreset,
    restoreShifts,
    upsertPreset,
    deletePreset,
    addAdjustment,
    deleteAdjustment,
    updatePaySettings,
    updateSettings,
    exportJSON,
    importJSON,
    exportMonthCSV,
    clearAllData
  };
}
