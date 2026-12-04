import { format, parseISO } from 'date-fns';
import { cs } from 'date-fns/locale';
import { CalendarPlus, Moon, Pencil, Plus, Trash2 } from 'lucide-react';
import { Shift, ShiftPreset } from '../types/shift';
import { doesShiftCrossMidnight, getPaidMinutes } from '../lib/calculations';
import { formatDurationCzech } from '../lib/uxHelpers';
import { isCzechHoliday } from '../lib/holidays';
import { SHIFT_TYPE_META } from '../lib/shiftTypes';
import { Sheet } from './ios/Sheet';
import { GroupedList } from './ios/GroupedList';
import { ListRow } from './ios/ListRow';
import { Button } from './ios/Button';
import { triggerHaptic } from './ios/haptics';

interface DayDetailSheetProps {
  isOpen: boolean;
  date: string | null;
  shifts: Shift[];
  paidBreak: boolean;
  standardPreset?: ShiftPreset;
  onClose: () => void;
  onAddShift: (date: string) => void;
  onQuickAddStandard: (preset: ShiftPreset, date: string) => void;
  onEditShift: (shift: Shift) => void;
  onDeleteShift: (id: string) => void;
}

export function DayDetailSheet({
  isOpen,
  date,
  shifts,
  paidBreak,
  standardPreset,
  onClose,
  onAddShift,
  onQuickAddStandard,
  onEditShift,
  onDeleteShift
}: DayDetailSheetProps) {
  if (!isOpen || !date) return null;

  const formatted = format(parseISO(date), 'EEEE d. MMMM', { locale: cs });
  const title = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  const holiday = isCzechHoliday(date);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      initialDetent="medium"
      leftAction={<span />}
      rightAction={
        <Button variant="plain" onClick={onClose}>
          Hotovo
        </Button>
      }
    >
      {holiday && (
        <div className="rounded-ios-row bg-ios-red/12 px-4 py-2 text-ios-footnote font-semibold text-ios-red">
          Státní svátek ČR
        </div>
      )}

      {shifts.length === 0 ? (
        <div className="py-4 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-ios-blue/12 text-ios-blue flex items-center justify-center mx-auto">
            <CalendarPlus className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <div className="space-y-1">
            <p className="text-ios-headline text-ios-label">Žádná směna</p>
            <p className="text-ios-subhead text-ios-secondary">
              Vyberte rychlou šablonu nebo zadejte vlastní čas.
            </p>
          </div>
          <div className="space-y-2 pt-1">
            {standardPreset && (
              <Button
                variant="primary"
                className="w-full"
                onClick={() => {
                  triggerHaptic(10);
                  onQuickAddStandard(standardPreset, date);
                  onClose();
                }}
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                Přidat {standardPreset.name}
              </Button>
            )}
            <Button
              variant="tinted"
              className="w-full"
              onClick={() => {
                onClose();
                onAddShift(date);
              }}
            >
              Přidat směnu
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <GroupedList footer="Klepnutím upravíte, přejetím doleva smažete.">
            {shifts.map((shift) => {
              const meta = SHIFT_TYPE_META[shift.type];
              const paidMins = getPaidMinutes(
                shift.startTime,
                shift.endTime,
                shift.breakMinutes,
                paidBreak
              );
              const overnight = doesShiftCrossMidnight(shift.startTime, shift.endTime);

              return (
                <ListRow
                  key={shift.id}
                  onClick={() => {
                    onClose();
                    onEditShift(shift);
                  }}
                  onSwipeDelete={() => onDeleteShift(shift.id)}
                  chevron
                  leftIcon={<span className={`block w-[4px] h-9 rounded-full ${meta.barColor}`} />}
                  label={
                    <span className="flex items-center gap-1.5 font-semibold">
                      {shift.startTime}–{shift.endTime}
                      {overnight && <Moon className="w-3.5 h-3.5 text-ios-indigo" strokeWidth={1.75} />}
                    </span>
                  }
                  subtitle={
                    <span>
                      {meta.label} · {formatDurationCzech(paidMins, overnight)}
                      {shift.note ? ` · ${shift.note}` : ''}
                    </span>
                  }
                />
              );
            })}
          </GroupedList>

          {/* Big thumb-friendly actions in bottom half */}
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="tinted"
              onClick={() => {
                onClose();
                onEditShift(shifts[0]);
              }}
            >
              <Pencil className="w-4 h-4" strokeWidth={1.75} />
              Upravit
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                onDeleteShift(shifts[0].id);
                if (shifts.length === 1) onClose();
              }}
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
              Smazat
            </Button>
          </div>

          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              onClose();
              onAddShift(date);
            }}
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            Přidat směnu
          </Button>
        </div>
      )}
    </Sheet>
  );
}