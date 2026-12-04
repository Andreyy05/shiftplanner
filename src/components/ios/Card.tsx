import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-ios-card bg-ios-card ios-card-shadow ${className}`}
    >
      {children}
    </div>
  );
}