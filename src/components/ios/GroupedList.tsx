import { Children, ReactNode } from 'react';

interface GroupedListProps {
  header?: string;
  footer?: string;
  children: ReactNode;
  className?: string;
}

export function GroupedList({ header, footer, children, className = '' }: GroupedListProps) {
  const items = Children.toArray(children).filter(Boolean);

  return (
    <section className={`space-y-1.5 ${className}`}>
      {header && (
        <h2 className="px-4 text-ios-footnote uppercase tracking-wide text-ios-secondary">
          {header}
        </h2>
      )}
      <div className="rounded-ios-card bg-ios-card ios-card-shadow overflow-hidden">
        {items.map((child, idx) => (
          <div key={idx} className="relative">
            {child}
            {idx < items.length - 1 && (
              <div
                aria-hidden="true"
                className="ml-4 h-[0.5px] bg-ios-separator"
              />
            )}
          </div>
        ))}
      </div>
      {footer && (
        <p className="px-4 text-ios-footnote text-ios-secondary">{footer}</p>
      )}
    </section>
  );
}