import { addMonths, format, isSameMonth, subMonths } from 'date-fns';
import { cs } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { triggerHaptic } from './ios/haptics';

interface MonthSwitcherProps {
  currentMonth: Date;
  onChangeMonth: (next: Date) => void;
}

export function MonthSwitcher({ currentMonth, onChangeMonth }: MonthSwitcherProps) {
  const isCurrent = isSameMonth(currentMonth, new Date());
  const title = format(currentMonth, 'LLLL yyyy', { locale: cs });
  const capitalizedTitle = title.charAt(0).toUpperCase() + title.slice(1);

  return (
    <div className="ios-chrome flex items-center justify-between gap-2">
      <h2 className="text-ios-title-2 text-ios-label tracking-tight">
        {capitalizedTitle}
      </h2>

      <div className="flex items-center gap-1">
        {!isCurrent && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onChangeMonth(new Date());
            }}
            className="min-h-[36px] px-3 mr-1 rounded-full text-ios-footnote font-semibold bg-ios-blue/12 text-ios-blue active:scale-95 transition-transform"
          >
            Dnes
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onChangeMonth(subMonths(currentMonth, 1));
          }}
          aria-label="Předchozí měsíc"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-ios-blue active:bg-ios-fill transition-colors"
        >
          <ChevronLeft className="w-6 h-6" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onChangeMonth(addMonths(currentMonth, 1));
          }}
          aria-label="Následující měsíc"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-ios-blue active:bg-ios-fill transition-colors"
        >
          <ChevronRight className="w-6 h-6" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}