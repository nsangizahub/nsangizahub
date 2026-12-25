import type { ReactNode } from 'react';
import { useScrollReveal } from '../../viewmodels/useScrollReveal';

type RevealVariant = 'fade-up' | 'fade-left' | 'fade-right' | 'zoom-in';

interface RevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  delayMs?: number;
  className?: string;
}

const HIDDEN_CLASSES: Record<RevealVariant, string> = {
  'fade-up': 'opacity-0 translate-y-7',
  'fade-left': 'opacity-0 -translate-x-7',
  'fade-right': 'opacity-0 translate-x-7',
  'zoom-in': 'opacity-0 scale-[0.96]',
};

export function Reveal({
  children,
  variant = 'fade-up',
  delayMs = 0,
  className = '',
}: RevealProps) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
        isVisible
          ? 'opacity-100 translate-x-0 translate-y-0 scale-100'
          : HIDDEN_CLASSES[variant]
      } ${className}`}
    >
      {children}
    </div>
  );
}
