import { ReactNode, useRef, useState } from 'react';
import { ChevronRight, Trash2 } from 'lucide-react';
import { triggerHaptic } from './haptics';

interface ListRowProps {
  label: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  leftIcon?: ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  onClick?: () => void;
  onSwipeDelete?: () => void;
  rightControl?: ReactNode;
  className?: string;
}

export function ListRow({
  label,
  subtitle,
  value,
  leftIcon,
  chevron = false,
  destructive = false,
  onClick,
  onSwipeDelete,
  rightControl,
  className = ''
}: ListRowProps) {
  const [offsetX, setOffsetX] = useState(0);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!onSwipeDelete) return;
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!onSwipeDelete || startXRef.current === null || startYRef.current === null) return;
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;
    if (Math.abs(dx) > Math.abs(dy) && dx < 0) {
      setOffsetX(Math.max(-84, dx));
    }
  };

  const handleTouchEnd = () => {
    if (!onSwipeDelete) return;
    if (offsetX < -48) {
      setOffsetX(-76);
    } else {
      setOffsetX(0);
    }
    startXRef.current = null;
    startYRef.current = null;
  };

  const content = (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        transform: offsetX !== 0 ? `translate3d(${offsetX}px, 0, 0)` : undefined,
        transition: startXRef.current ? 'none' : 'transform 0.24s cubic-bezier(0.32, 0.72, 0, 1)'
      }}
      className={`relative z-10 bg-ios-card min-h-[48px] px-4 py-2.5 flex items-center justify-between gap-3 ${
        onClick ? 'active:bg-[var(--ios-row-highlight)] transition-colors cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {leftIcon && <span className="shrink-0">{leftIcon}</span>}
        <div className="min-w-0 flex-1">
          <div
            className={`text-ios-body truncate ${
              destructive ? 'text-ios-red' : 'text-ios-label'
            }`}
          >
            {label}
          </div>
          {subtitle && (
            <div className="text-ios-footnote text-ios-secondary truncate">{subtitle}</div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {value !== undefined && (
          <span className="text-ios-body text-ios-secondary">{value}</span>
        )}
        {rightControl}
        {chevron && (
          <ChevronRight className="w-4 h-4 text-ios-tertiary" strokeWidth={2} />
        )}
      </div>
    </div>
  );

  const wrapped = onClick ? (
    <button
      type="button"
      onClick={() => {
        if (offsetX !== 0) {
          setOffsetX(0);
          return;
        }
        onClick();
      }}
      className="ios-chrome w-full text-left block"
    >
      {content}
    </button>
  ) : (
    content
  );

  if (!onSwipeDelete) return wrapped;

  return (
    <div className="relative overflow-hidden bg-ios-red">
      <button
        type="button"
        onClick={() => {
          triggerHaptic(10);
          setOffsetX(0);
          onSwipeDelete();
        }}
        aria-label="Smazat"
        className="absolute inset-y-0 right-0 w-[76px] flex flex-col items-center justify-center text-white text-ios-caption font-semibold"
      >
        <Trash2 className="w-4 h-4 mb-0.5" strokeWidth={1.75} />
        <span>Smazat</span>
      </button>
      {wrapped}
    </div>
  );
}