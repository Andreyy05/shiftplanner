import { ShiftType } from '../types/shift';

export interface ShiftTypeMeta {
  label: string;
  shortLabel: string;
  dotColor: string;
  barColor: string;
  pillClass: string;
}

export const SHIFT_TYPE_META: Record<ShiftType, ShiftTypeMeta> = {
  morning: {
    label: 'Ranní',
    shortLabel: 'Ranní',
    dotColor: 'var(--ios-teal)',
    barColor: 'bg-ios-teal',
    pillClass: 'bg-ios-teal/15 text-ios-teal'
  },
  afternoon: {
    label: 'Odpolední',
    shortLabel: 'Odpol.',
    dotColor: 'var(--ios-orange)',
    barColor: 'bg-ios-orange',
    pillClass: 'bg-ios-orange/15 text-ios-orange'
  },
  night: {
    label: 'Noční',
    shortLabel: 'Noční',
    dotColor: 'var(--ios-indigo)',
    barColor: 'bg-ios-indigo',
    pillClass: 'bg-ios-indigo/15 text-ios-indigo'
  },
  custom: {
    label: 'Vlastní',
    shortLabel: 'Směna',
    dotColor: 'var(--ios-green)',
    barColor: 'bg-ios-green',
    pillClass: 'bg-ios-green/15 text-ios-green'
  }
};

export const SHIFT_TYPE_LIST: ShiftType[] = ['morning', 'afternoon', 'night', 'custom'];