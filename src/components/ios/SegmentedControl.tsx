import { triggerHaptic } from './haptics';

export interface SegmentOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: Array<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel
}: SegmentedControlProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.id === value)
  );

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="ios-chrome relative grid rounded-[9px] bg-ios-fill p-[2px]"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <div
        aria-hidden="true"
        className="absolute top-[2px] bottom-[2px] rounded-[7px] bg-ios-elevated shadow-[0_1px_3px_rgba(0,0,0,0.12),0_1px_1px_rgba(0,0,0,0.04)] transition-transform duration-250 ease-[cubic-bezier(0.32,0.72,0,1)]"
        style={{
          width: `calc((100% - 4px) / ${options.length})`,
          transform: `translateX(${activeIndex * 100}%)`
        }}
      />
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              if (!selected) {
                triggerHaptic(6);
                onChange(option.id);
              }
            }}
            className={`relative z-10 min-h-[32px] px-2 py-1 text-ios-footnote font-semibold transition-colors ${
              selected ? 'text-ios-label' : 'text-ios-secondary'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}