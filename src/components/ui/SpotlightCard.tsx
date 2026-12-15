import { useState, type PointerEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface SpotlightCardProps {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  autoActive?: boolean;
}

export function SpotlightCard({
  children,
  onClick,
  className = '',
  autoActive = false,
}: SpotlightCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [pointer, setPointer] = useState<{ x: number; y: number; inside: boolean }>({
    x: 0,
    y: 0,
    inside: false,
  });

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointer({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      inside: true,
    });
  };

  const handlePointerLeave = () => {
    setPointer((prev) => ({ ...prev, inside: false }));
  };

  const isHighlighted = pointer.inside || autoActive;

  return (
    <motion.button
      type="button"
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`group relative flex w-full items-start justify-between overflow-hidden rounded-xl border bg-white p-5 text-left transition-[border-color,box-shadow] duration-300 dark:bg-neutral-900 ${
        isHighlighted
          ? 'border-red-300 shadow-[0_6px_24px_-8px_rgba(220,38,38,0.22)] dark:border-rose-500/45 dark:shadow-[0_8px_28px_-8px_rgba(225,29,72,0.32)]'
          : 'border-slate-200 shadow-xs dark:border-neutral-800'
      } ${className}`.trim()}
    >
      {/* Interior radial spotlight wash (tracks cursor or gently rests on active card) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          isHighlighted ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: pointer.inside
            ? `radial-gradient(380px circle at ${pointer.x}px ${pointer.y}px, rgba(225, 29, 72, 0.16), transparent 70%)`
            : 'radial-gradient(420px circle at 62% 58%, rgba(225, 29, 72, 0.15), transparent 72%)',
        }}
      />

      {/* Crisp cursor-tracking border glow rim */}
      {pointer.inside && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl p-[1px]"
          style={{
            background: `radial-gradient(240px circle at ${pointer.x}px ${pointer.y}px, rgba(244, 63, 94, 0.65), transparent 70%)`,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />
      )}

      <div className="relative z-10 flex w-full items-start justify-between gap-4">
        {children}
      </div>
    </motion.button>
  );
}
