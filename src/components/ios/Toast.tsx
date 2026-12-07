import { CheckCircle2 } from 'lucide-react';
import { triggerHaptic } from './haptics';

interface ToastProps {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
}

export function Toast({ message, actionLabel, onAction }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 z-40 flex justify-center px-4 pointer-events-none animate-ios-sheet-up"
      style={{ bottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto w-full max-w-sm rounded-2xl bg-ios-elevated/95 backdrop-blur-xl ios-card-shadow border border-[var(--ios-separator)] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-5 h-5 text-ios-green shrink-0" strokeWidth={2} />
          <span className="text-ios-subhead font-medium text-ios-label truncate">{message}</span>
        </div>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              onAction();
            }}
            className="min-h-[36px] px-3 rounded-xl bg-ios-blue/12 text-ios-blue text-ios-subhead font-semibold shrink-0 active:scale-95 transition-transform"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}