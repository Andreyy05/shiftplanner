import { ReactNode } from 'react';

interface NavBarProps {
  title: string;
  collapsed: boolean;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
}

export function NavBar({ title, collapsed, leftAction, rightAction }: NavBarProps) {
  return (
    <header
      className={`ios-chrome sticky top-0 z-20 transition-colors duration-200 ${
        collapsed ? 'ios-material-nav ios-hairline-b' : 'bg-ios-bg/0'
      }`}
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)'
      }}
    >
      <div className="mx-auto max-w-lg px-4 h-[44px] grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex items-center justify-start">{leftAction}</div>
        <div
          className={`text-ios-headline text-ios-label text-center truncate transition-opacity duration-200 ${
            collapsed ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {title}
        </div>
        <div className="flex items-center justify-end">{rightAction}</div>
      </div>

      {!collapsed && (
        <div className="mx-auto max-w-lg px-4 pb-2 pt-0.5">
          <h1 className="text-ios-large-title text-ios-label tracking-tight">{title}</h1>
        </div>
      )}
    </header>
  );
}