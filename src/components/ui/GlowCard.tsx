import { useCallback, useRef, type HTMLAttributes, type ReactNode } from 'react';

interface GlowCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
}

/**
 * Interactive surface card with restrained cursor-position-aware radial blue glow,
 * 2px hover elevation, and subtle border illumination.
 */
export function GlowCard({ children, className = '', ...props }: GlowCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`cc-glow-card relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[10px] ${className}`}
      {...props}
    >
      <div
        aria-hidden="true"
        className="cc-glow-overlay pointer-events-none absolute inset-0"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
