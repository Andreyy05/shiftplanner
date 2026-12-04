import { triggerHaptic } from './haptics';

interface ActionSheetProps {
  isOpen: boolean;
  title: string;
  message?: string;
  destructiveLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ActionSheet({
  isOpen,
  title,
  message,
  destructiveLabel,
  cancelLabel = 'Zrušit',
  onConfirm,
  onCancel
}: ActionSheetProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 px-2 animate-ios-fade"
      style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="ios-chrome w-full max-w-lg space-y-2 animate-ios-sheet-up"
      >
        <div className="rounded-[14px] bg-ios-elevated/95 backdrop-blur-xl overflow-hidden">
          <div className="px-4 py-3.5 text-center ios-hairline-b">
            <p className="text-ios-footnote font-semibold text-ios-secondary">{title}</p>
            {message && (
              <p className="text-ios-caption text-ios-secondary mt-1">{message}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(12);
              onConfirm();
            }}
            className="w-full min-h-[56px] text-[20px] font-normal text-ios-red active:bg-ios-row-highlight transition-colors"
          >
            {destructiveLabel}
          </button>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="w-full min-h-[56px] rounded-[14px] bg-ios-elevated text-[20px] font-semibold text-ios-blue active:bg-ios-row-highlight transition-colors"
        >
          {cancelLabel}
        </button>
      </div>
    </div>
  );
}