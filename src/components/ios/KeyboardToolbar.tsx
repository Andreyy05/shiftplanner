import { useEffect, useState } from 'react';
import { triggerHaptic } from './haptics';

/**
 * Tracks iOS Safari visualViewport keyboard height and shows an accessory "Hotovo" bar
 * above the virtual keyboard when an input is focused.
 */
export function KeyboardToolbar() {
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [hasFocusedInput, setHasFocusedInput] = useState(false);

  useEffect(() => {
    const isFormField = (el: EventTarget | null): el is HTMLElement => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA') return true;
      if (tag === 'INPUT') {
        const type = (el as HTMLInputElement).type;
        return type !== 'checkbox' && type !== 'radio' && type !== 'file';
      }
      return false;
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!isFormField(e.target)) return;
      setHasFocusedInput(true);
      const target = e.target;
      window.setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 280);
    };

    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isFormField(document.activeElement)) {
          setHasFocusedInput(false);
        }
      }, 80);
    };

    const updateViewport = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      const offset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKeyboardOffset(offset > 80 ? offset : 0);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);

    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
    };
  }, []);

  if (!hasFocusedInput || keyboardOffset === 0) return null;

  return (
    <div
      className="ios-chrome fixed inset-x-0 z-[60] h-[42px] px-4 flex items-center justify-end ios-material-nav ios-hairline-t ios-hairline-b animate-ios-fade"
      style={{ bottom: `${keyboardOffset}px` }}
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          triggerHaptic(6);
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          setHasFocusedInput(false);
        }}
        className="min-h-[36px] px-3 text-ios-headline text-ios-blue active:opacity-60"
      >
        Hotovo
      </button>
    </div>
  );
}
