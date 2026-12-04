import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Sheet } from './ios/Sheet';
import { Button } from './ios/Button';
import { triggerHaptic } from './ios/haptics';

interface MonthYearPickerModalProps {
  isOpen: boolean;
  currentMonth: Date;
  onSelectMonth: (next: Date) => void;
  onClose: () => void;
}

const MONTHS_CS = [
  'Leden',
  'Únor',
  'Březen',
  'Duben',
  'Květen',
  'Červen',
  'Červenec',
  'Srpen',
  'Září',
  'Říjen',
  'Listopad',
  'Prosinec'
];

export function MonthYearPickerModal({
  isOpen,
  currentMonth,
  onSelectMonth,
  onClose
}: MonthYearPickerModalProps) {
  const [year, setYear] = useState(() => currentMonth.getFullYear());
  const selectedYear = currentMonth.getFullYear();
  const selectedMonth = currentMonth.getMonth();

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Vybrat měsíc"
      initialDetent="medium"
      rightAction={
        <Button
          variant="plain"
          onClick={() => {
            onSelectMonth(new Date());
            onClose();
          }}
        >
          Dnes
        </Button>
      }
    >
      <div className="flex items-center justify-between px-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            setYear((y) => y - 1);
          }}
          aria-label="Předchozí rok"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-ios-blue active:bg-ios-fill"
        >
          <ChevronLeft className="w-6 h-6" strokeWidth={2} />
        </button>
        <span className="text-ios-title-2 text-ios-label">{year}</span>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            setYear((y) => y + 1);
          }}
          aria-label="Následující rok"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-ios-blue active:bg-ios-fill"
        >
          <ChevronRight className="w-6 h-6" strokeWidth={2} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {MONTHS_CS.map((name, idx) => {
          const isCurrent = year === selectedYear && idx === selectedMonth;
          return (
            <button
              key={name}
              type="button"
              onClick={() => {
                triggerHaptic(8);
                onSelectMonth(new Date(year, idx, 1));
                onClose();
              }}
              className={`ios-chrome min-h-[48px] rounded-ios-row text-ios-subhead font-semibold transition-transform active:scale-95 ${
                isCurrent
                  ? 'bg-ios-blue text-white'
                  : 'bg-ios-card ios-card-shadow text-ios-label'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}