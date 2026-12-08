import { ReactNode, useEffect, useRef, useState } from 'react';
import { triggerHaptic } from './haptics';

interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  initialDetent?: 'medium' | 'large';
  allowDetentExpand?: boolean;
  children: ReactNode;
}

export function Sheet({
  isOpen,
  onClose,
  title,
  leftAction,
  rightAction,
  initialDetent = 'large',
  allowDetentExpand = true,
  children
}: SheetProps) {
  const [detent, setDetent] = useState<'medium' | 'large'>(initialDetent);
  const [dragY, setDragY] = useState(0);
  const [keyboardPad, setKeyboardPad] = useState(0);
  const startYRef = useRef<number | null>(null);
  const edgeStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setKeyboardPad(0);
      return;
    }
    const update = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      const offset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKeyboardPad(offset > 80 ? offset + 42 : 0);
    };
    update();
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    return () => {
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startYRef.current === null) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) {
      setDragY(delta);
    } else if (allowDetentExpand && delta < -36 && detent === 'medium') {
      setDetent('large');
      startYRef.current = e.touches[0].clientY;
      setDragY(0);
    }
  };

  const handleTouchEnd = () => {
    if (dragY > 110) {
      triggerHaptic(8);
      setDragY(0);
      startYRef.current = null;
      onClose();
      return;
    }
    if (allowDetentExpand && dragY > 45 && detent === 'large') {
      setDetent('medium');
    }
    setDragY(0);
    startYRef.current = null;
  };

  const maxH = detent === 'large' ? 'max-h-[92dvh]' : 'max-h-[68dvh]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 animate-ios-fade"
      onClick={onClose}
    >
      <div
        onTouchStart={(e) => {
          const x = e.touches[0].clientX;
          edgeStartXRef.current = x < 32 ? x : null;
        }}
        onTouchEnd={(e) => {
          if (edgeStartXRef.current !== null) {
            const dx = e.changedTouches[0].clientX - edgeStartXRef.current;
            edgeStartXRef.current = null;
            if (dx > 85) {
              triggerHaptic(8);
              onClose();
            }
          }
        }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: dragY > 0 ? 'none' : 'transform 0.34s cubic-bezier(0.32, 0.72, 0, 1)',
          paddingBottom: keyboardPad > 0 ? `${keyboardPad}px` : 'calc(1rem + env(safe-area-inset-bottom))'
        }}
        className={`w-full max-w-lg rounded-t-ios-sheet bg-ios-bg overflow-hidden flex flex-col ${maxH} animate-ios-sheet-up`}
      >
        {/* Drag handle & iOS navigation bar header */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="ios-chrome shrink-0 pt-2 pb-2.5 px-4 bg-ios-elevated ios-hairline-b touch-none"
        >
          <div className="w-9 h-[5px] rounded-full bg-ios-tertiary mx-auto mb-2.5" />
          <div className="grid grid-cols-[1fr_auto_1fr] items-center min-h-[34px]">
            <div className="flex items-center justify-start">
              {leftAction ?? (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-1 text-ios-body text-ios-blue active:opacity-60"
                >
                  Zrušit
                </button>
              )}
            </div>
            <h2 className="text-ios-headline text-ios-label text-center truncate px-2">
              {title}
            </h2>
            <div className="flex items-center justify-end">{rightAction}</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-6 space-y-5">{children}</div>
      </div>
    </div>
  );
}