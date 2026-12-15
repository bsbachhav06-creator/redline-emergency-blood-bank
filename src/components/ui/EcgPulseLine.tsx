import { motion, useReducedMotion } from 'framer-motion';

const ECG_WAVEFORM_PATH =
  'M 0 26 L 118 26 L 130 26 L 140 19 L 150 31 L 164 8 L 178 37 L 190 26 L 236 26 L 248 21 L 260 26 L 382 26 L 394 19 L 404 31 L 418 8 L 432 37 L 444 26 L 492 26 L 504 21 L 516 26 L 638 26 L 650 19 L 660 31 L 674 8 L 688 37 L 700 26 L 820 26';

export function EcgPulseLine({ className = '' }: { className?: string }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={`relative h-11 w-full overflow-hidden bg-transparent ${className}`.trim()}
      aria-hidden="true"
    >
      {/* Subtle horizontal reference guide */}
      <div className="pointer-events-none absolute inset-x-0 top-[14px] h-px bg-red-700/10" />

      <svg
        viewBox="0 0 820 44"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <filter id="ecg-soft-glow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Faint resting baseline trace */}
        <path
          d={ECG_WAVEFORM_PATH}
          fill="none"
          stroke="rgba(185, 28, 28, 0.16)"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Sweeping live cardiac trace */}
        {prefersReducedMotion ? (
          <path
            d={ECG_WAVEFORM_PATH}
            fill="none"
            stroke="#dc2626"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <motion.path
            d={ECG_WAVEFORM_PATH}
            fill="none"
            stroke="#dc2626"
            strokeWidth={2.1}
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#ecg-soft-glow)"
            initial={{ pathLength: 0.05, pathOffset: 0, opacity: 0.9 }}
            animate={{
              pathLength: [0.04, 0.45, 0.45, 0.04],
              pathOffset: [0, 0.25, 0.96, 0.96],
              opacity: [0.35, 1, 0.95, 0],
            }}
            transition={{
              duration: 3.1,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        )}
      </svg>
    </div>
  );
}
