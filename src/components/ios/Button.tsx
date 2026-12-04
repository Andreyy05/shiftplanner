import { ButtonHTMLAttributes, ReactNode } from 'react';
import { triggerHaptic } from './haptics';

type ButtonVariant = 'primary' | 'tinted' | 'plain' | 'destructive';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'lg',
  className = '',
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const sizeClass =
    variant === 'plain'
      ? 'min-h-[44px] px-2 text-ios-body'
      : size === 'lg'
      ? 'min-h-[50px] px-5 rounded-[14px] text-ios-headline'
      : 'min-h-[44px] px-4 rounded-ios-row text-ios-subhead font-semibold';

  const variantClass: Record<ButtonVariant, string> = {
    primary: 'bg-ios-blue text-white disabled:opacity-40',
    tinted: 'bg-ios-blue/15 text-ios-blue disabled:opacity-40',
    plain: 'bg-transparent text-ios-blue font-semibold disabled:opacity-40',
    destructive: 'bg-ios-red/12 text-ios-red font-semibold disabled:opacity-40'
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        triggerHaptic(8);
        onClick?.(e);
      }}
      className={`ios-chrome inline-flex items-center justify-center gap-2 transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ios-blue ${sizeClass} ${variantClass[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}