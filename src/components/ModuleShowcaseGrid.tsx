import { useEffect, useState, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarClock,
  ClipboardList,
  Droplets,
  FlaskConical,
  HeartHandshake,
  ShieldCheck,
  Stethoscope,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SectionId } from '../types/schema';

interface ModuleCardDef {
  id: SectionId;
  name: string;
  table: string;
  category: string;
  icon: LucideIcon;
}

const MODULES: readonly ModuleCardDef[] = [
  { id: 'donors', name: 'Donors', table: 'donor', category: 'Registry', icon: HeartHandshake },
  { id: 'recipients', name: 'Recipients', table: 'recipient', category: 'Registry', icon: Activity },
  { id: 'hospitals', name: 'Hospitals', table: 'hospital', category: 'Registry', icon: Building2 },
  { id: 'blood-banks', name: 'Blood Banks', table: 'blood_bank', category: 'Registry', icon: Warehouse },
  { id: 'blood-stock', name: 'Blood Inventory', table: 'blood_stock', category: 'Clinical', icon: Droplets },
  { id: 'donations', name: 'Donations', table: 'blood_donation', category: 'Clinical', icon: Activity },
  { id: 'requests', name: 'Blood Requests', table: 'blood_request', category: 'Clinical', icon: ClipboardList },
  { id: 'transactions', name: 'Transactions', table: 'blood_transaction', category: 'Clinical', icon: ArrowRight },
  { id: 'blood-tests', name: 'Blood Tests', table: 'blood_test', category: 'Lab Safety', icon: FlaskConical },
  { id: 'doctors', name: 'Doctors', table: 'doctor', category: 'Staffing', icon: Stethoscope },
  { id: 'staff', name: 'Staff', table: 'staff', category: 'Staffing', icon: ShieldCheck },
  { id: 'appointments', name: 'Appointments', table: 'appointment', category: 'Scheduling', icon: CalendarClock },
] as const;

export function ModuleShowcaseGrid() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [spotlight, setSpotlight] = useState<{ index: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % MODULES.length);
    }, 1700);
    return () => window.clearInterval(timer);
  }, [paused]);

  const handleMouseMove = (index: number, e: MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      index,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div
      className="mt-7 grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
      onMouseLeave={() => {
        setPaused(false);
        setSpotlight(null);
      }}
    >
      {MODULES.map((mod, idx) => {
        const Icon = mod.icon;
        const isHighlighted = idx === activeIndex;
        const row = Math.floor(idx / 4);
        const col = idx % 4;
        const diagonalDelay = (row + col) * 0.055;
        const spot = spotlight?.index === idx ? spotlight : null;

        return (
          <motion.div
            key={mod.table}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              type: 'spring',
              stiffness: 260,
              damping: 22,
              delay: diagonalDelay,
            }}
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="relative"
          >
            <Link
              to={`/app/${mod.id}`}
              onMouseEnter={() => {
                setPaused(true);
                setActiveIndex(idx);
              }}
              onMouseMove={(e) => handleMouseMove(idx, e)}
              onFocus={() => {
                setPaused(true);
                setActiveIndex(idx);
              }}
              onBlur={() => setPaused(false)}
              className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs transition-colors hover:border-red-300 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-red-700"
            >
              {/* Gliding spring highlight ring across the 12 modules */}
              {isHighlighted && (
                <motion.span
                  layoutId="module-active-ring"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-red-700/75 bg-red-50/45 dark:border-red-500/80 dark:bg-red-950/35"
                />
              )}

              {/* Cursor-tracking radial spotlight */}
              {spot && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                  style={{
                    background: `radial-gradient(140px circle at ${spot.x}px ${spot.y}px, rgba(185, 28, 28, 0.14), transparent 70%)`,
                  }}
                />
              )}

              <div className="relative z-10 flex min-w-0 items-center gap-3">
                <motion.div
                  animate={isHighlighted ? { scale: [1, 1.12, 1], rotate: [0, -6, 0] } : { scale: 1, rotate: 0 }}
                  transition={{ duration: 0.45 }}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    isHighlighted
                      ? 'border-red-200 bg-red-800 text-white shadow-xs dark:border-red-700'
                      : 'border-red-100 bg-red-50 text-red-700 group-hover:bg-red-800 group-hover:text-white dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </motion.div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-neutral-100">{mod.name}</p>
                    <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:inline-block dark:bg-neutral-800 dark:text-neutral-400">
                      {mod.category}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-slate-500 dark:text-neutral-400">{mod.table}</p>
                </div>
              </div>

              <ArrowUpRight
                className={`relative z-10 h-4 w-4 shrink-0 transition-all duration-200 ${
                  isHighlighted
                    ? 'translate-x-0 translate-y-0 text-red-800 opacity-100 dark:text-red-400'
                    : '-translate-x-1 translate-y-1 text-slate-400 opacity-0 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-red-800 group-hover:opacity-100 dark:group-hover:text-red-400'
                }`}
                aria-hidden="true"
              />
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
