import { ShiftType } from '../types/shift';

export interface ShiftTypeMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  cellClass: string;
  dotClass: string;
}

export const SHIFT_TYPE_META: Record<ShiftType, ShiftTypeMeta> = {
  morning: {
    label: 'Ranní',
    shortLabel: 'Ranní',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200 border-sky-200 dark:border-sky-800',
    cellClass: 'bg-sky-50 border-sky-300 dark:bg-sky-950/60 dark:border-sky-700',
    dotClass: 'bg-sky-500'
  },
  afternoon: {
    label: 'Odpolední',
    shortLabel: 'Odpol.',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 border-amber-200 dark:border-amber-800',
    cellClass: 'bg-amber-50 border-amber-300 dark:bg-amber-950/60 dark:border-amber-700',
    dotClass: 'bg-amber-500'
  },
  night: {
    label: 'Noční',
    shortLabel: 'Noční',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800',
    cellClass: 'bg-indigo-50 border-indigo-300 dark:bg-indigo-950/60 dark:border-indigo-700',
    dotClass: 'bg-indigo-500'
  },
  custom: {
    label: 'Vlastní',
    shortLabel: 'Směna',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
    cellClass: 'bg-emerald-50 border-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-700',
    dotClass: 'bg-emerald-500'
  }
};

export const SHIFT_TYPE_LIST: ShiftType[] = ['morning', 'afternoon', 'night', 'custom'];