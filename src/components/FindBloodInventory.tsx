import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Clock,
  Droplets,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getBankDirectionsUrl } from '../data/bankLocations';
import { createSeedDatabase } from '../data/mockDatabase';
import { BLOOD_GROUPS, type BloodBank, type BloodStock } from '../types/schema';
import { FadeInView } from './ui/MotionPrimitives';

type BloodGroupCode = (typeof BLOOD_GROUPS)[number];

const CARD_ORDER: readonly BloodGroupCode[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

const TARGET_UNITS: Record<BloodGroupCode, number> = {
  'A+': 50,
  'A-': 30,
  'B+': 45,
  'B-': 30,
  'AB+': 35,
  'AB-': 25,
  'O+': 55,
  'O-': 35,
};

const RBC_COMPATIBILITY: Record<
  BloodGroupCode,
  { donateTo: readonly BloodGroupCode[]; receiveFrom: readonly BloodGroupCode[] }
> = {
  'A+': {
    donateTo: ['A+', 'AB+'],
    receiveFrom: ['A+', 'A-', 'O+', 'O-'],
  },
  'A-': {
    donateTo: ['A+', 'A-', 'AB+', 'AB-'],
    receiveFrom: ['A-', 'O-'],
  },
  'B+': {
    donateTo: ['B+', 'AB+'],
    receiveFrom: ['B+', 'B-', 'O+', 'O-'],
  },
  'B-': {
    donateTo: ['B+', 'B-', 'AB+', 'AB-'],
    receiveFrom: ['B-', 'O-'],
  },
  'AB+': {
    donateTo: ['AB+'],
    receiveFrom: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  },
  'AB-': {
    donateTo: ['AB+', 'AB-'],
    receiveFrom: ['A-', 'B-', 'AB-', 'O-'],
  },
  'O+': {
    donateTo: ['A+', 'B+', 'AB+', 'O+'],
    receiveFrom: ['O+', 'O-'],
  },
  'O-': {
    donateTo: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    receiveFrom: ['O-'],
  },
};

interface CenterStockRow {
  stock: BloodStock;
  bank: BloodBank;
}

interface BloodGroupSummary {
  group: BloodGroupCode;
  units: number;
  target: number;
  percent: number;
  lowStock: boolean;
  centerCount: number;
  entries: CenterStockRow[];
}

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).toLowerCase();
}

export function FindBloodInventory() {
  const prefersReducedMotion = useReducedMotion();
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | BloodGroupCode>('ALL');
  const [updatedAt, setUpdatedAt] = useState(() => formatClockTime(new Date()));
  const [refreshTick, setRefreshTick] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeSummary, setActiveSummary] = useState<BloodGroupSummary | null>(null);

  const summaries = useMemo<BloodGroupSummary[]>(() => {
    const db = createSeedDatabase();
    const bankById = new Map(db.bloodBanks.map((b) => [b.bank_id, b]));

    return CARD_ORDER.map((group) => {
      const entries: CenterStockRow[] = db.bloodStock
        .filter((s) => s.blood_group === group && s.units_available > 0)
        .map((stock) => {
          const bank = bankById.get(stock.bank_id);
          return bank ? { stock, bank } : null;
        })
        .filter((row): row is CenterStockRow => row !== null);

      const units = entries.reduce((sum, item) => sum + item.stock.units_available, 0);
      const centerCount = new Set(entries.map((item) => item.bank.bank_id)).size;
      const target = TARGET_UNITS[group];
      const percent = Math.min(100, Math.round((units / target) * 100));
      const lowStock = units <= 15;

      return {
        group,
        units,
        target,
        percent,
        lowStock,
        centerCount,
        entries,
      };
    });
  }, []);

  const visibleCards = useMemo(() => {
    if (selectedFilter === 'ALL') return summaries;
    return summaries.filter((item) => item.group === selectedFilter);
  }, [summaries, selectedFilter]);

  useEffect(() => {
    if (!activeSummary) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveSummary(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSummary]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setUpdatedAt(formatClockTime(new Date()));
    setRefreshTick((prev) => prev + 1);
    window.setTimeout(() => setIsRefreshing(false), 550);
  };

  return (
    <section id="find-blood" className="mx-auto max-w-7xl px-4 pb-9 sm:px-6 sm:pb-12">
      <div className="relative isolate overflow-hidden rounded-2xl border border-red-200/75 bg-gradient-to-br from-white via-rose-50/35 to-[#faf9f6] p-5 shadow-xs sm:p-8 dark:border-neutral-800 dark:from-[#1b080e] dark:via-[#12090c] dark:to-[#090909]">
        {/* Header + Filter Controls */}
        <FadeInView className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 shadow-2xs dark:border-neutral-800 dark:bg-black/45 dark:text-neutral-300">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />
                Live Network Inventory
              </span>
              <span className="text-slate-300 dark:text-neutral-700" aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-neutral-400">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Updated {updatedAt}
              </span>
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-[26px] dark:text-neutral-100">
              Find the Blood You Need
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
              Check real-time blood group availability across our connected blood banks. Click any
              blood group card to inspect compatibility and center stock.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter inventory by blood group"
          >
            <button
              type="button"
              onClick={() => setSelectedFilter('ALL')}
              aria-pressed={selectedFilter === 'ALL'}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                selectedFilter === 'ALL'
                  ? 'border-red-700 bg-red-700 text-white shadow-xs dark:border-rose-500 dark:bg-rose-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-800 dark:border-neutral-800 dark:bg-black/50 dark:text-neutral-300 dark:hover:border-rose-500/40'
              }`}
            >
              All
            </button>
            {CARD_ORDER.map((group) => {
              const active = selectedFilter === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedFilter(group)}
                  aria-pressed={active}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                    active
                      ? 'border-red-700 bg-red-700 text-white shadow-xs dark:border-rose-500 dark:bg-rose-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-800 dark:border-neutral-800 dark:bg-black/50 dark:text-neutral-300 dark:hover:border-rose-500/40'
                  }`}
                >
                  {group}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleRefresh}
              className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-red-300 hover:text-red-800 dark:border-neutral-700 dark:bg-black/55 dark:text-neutral-200 dark:hover:border-rose-500/50 dark:hover:text-white"
            >
              <RefreshCw
                className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </FadeInView>

        {/* Blood Bag Cards Grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleCards.map((item, idx) => (
            <motion.button
              key={`${item.group}-${refreshTick}`}
              type="button"
              onClick={() => setActiveSummary(item)}
              whileHover={prefersReducedMotion ? undefined : { y: -3 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
              transition={{ duration: 0.18 }}
              className={`group relative flex h-[178px] flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                item.lowStock
                  ? 'border-amber-400/90 bg-white shadow-xs hover:border-amber-500 dark:border-amber-500/55 dark:bg-[#1a0f12] dark:hover:border-amber-400'
                  : 'border-slate-200/95 bg-white shadow-xs hover:border-red-300 dark:border-neutral-800 dark:bg-[#170c10] dark:hover:border-rose-500/55'
              }`}
            >
              {/* Blood Bag Top Slot Notch */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-1/2 h-1.5 w-14 -translate-x-1/2 rounded-full bg-slate-200/90 dark:bg-black/65"
              />

              {/* Animated Liquid Fill Level with Seamless Water Wave */}
              <motion.div
                aria-hidden="true"
                initial={prefersReducedMotion ? false : { height: '0%' }}
                animate={{ height: `${Math.max(18, Math.round(item.percent * 0.72))}%` }}
                transition={{
                  duration: 0.85,
                  delay: idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none absolute inset-x-0 bottom-0"
              >
                {/* Dual-layer animated wave meniscus */}
                <div className="absolute -top-[13px] right-0 left-0 h-[14px] overflow-hidden">
                  <motion.svg
                    viewBox="0 0 240 16"
                    preserveAspectRatio="none"
                    animate={prefersReducedMotion ? undefined : { x: ['0%', '-50%'] }}
                    transition={{
                      duration: 4.4 + (idx % 3) * 0.55,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    className="absolute inset-y-0 left-0 h-full w-[200%]"
                  >
                    <path
                      d="M0 8 Q 30 2, 60 8 T 120 8 T 180 8 T 240 8 L 240 16 L 0 16 Z"
                      className={
                        item.lowStock
                          ? 'fill-rose-200/55 dark:fill-rose-900/45'
                          : 'fill-rose-200/65 dark:fill-rose-800/50'
                      }
                    />
                  </motion.svg>

                  <motion.svg
                    viewBox="0 0 240 16"
                    preserveAspectRatio="none"
                    animate={prefersReducedMotion ? undefined : { x: ['-50%', '0%'] }}
                    transition={{
                      duration: 3.1 + (idx % 4) * 0.4,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    className="absolute inset-y-0 left-0 h-full w-[200%]"
                  >
                    <path
                      d="M0 9 Q 30 3, 60 9 T 120 9 T 180 9 T 240 9 L 240 16 L 0 16 Z"
                      className={
                        item.lowStock
                          ? 'fill-rose-100/75 dark:fill-rose-800/55'
                          : 'fill-rose-200/80 dark:fill-rose-800/65'
                      }
                    />
                    <path
                      d="M0 9 Q 30 3, 60 9 T 120 9 T 180 9 T 240 9"
                      fill="none"
                      strokeWidth="1.5"
                      className="stroke-rose-500/75 dark:stroke-rose-400/80"
                    />
                  </motion.svg>
                </div>

                {/* Liquid Body Fill */}
                <div
                  className={`h-full w-full ${
                    item.lowStock
                      ? 'bg-gradient-to-t from-red-200/75 via-rose-100/60 to-rose-100/75 dark:from-red-900/70 dark:via-rose-900/50 dark:to-rose-800/55'
                      : 'bg-gradient-to-t from-red-200/85 via-rose-200/65 to-rose-200/80 dark:from-red-900/75 dark:via-rose-900/55 dark:to-rose-800/65'
                  }`}
                />
              </motion.div>

              {/* Right-Side Liquid Level Gauge Ticks */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 right-3 flex flex-col justify-between text-right font-mono text-[9px] text-slate-400/70 dark:text-neutral-500/75"
              >
                <span>75 —</span>
                <span>50 —</span>
                <span>25 —</span>
              </div>

              {/* Card Top Row */}
              <div className="relative z-10 flex items-start justify-between gap-2 pt-1.5">
                <div>
                  <span className="block text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {item.group}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-neutral-400">
                    {item.centerCount} {item.centerCount === 1 ? 'center' : 'centers'}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    item.lowStock
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/75 dark:text-amber-300'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/75 dark:text-emerald-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      item.lowStock ? 'bg-amber-500 dark:bg-amber-400' : 'bg-emerald-500 dark:bg-emerald-400'
                    }`}
                    aria-hidden="true"
                  />
                  {item.lowStock ? 'Low Stock' : 'Available'}
                </span>
              </div>

              {/* Card Middle Units + Hover Prompt */}
              <div className="relative z-10 mt-2 flex items-baseline justify-between pr-6">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {item.units}
                  </span>
                  <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-300">
                    UNITS
                  </span>
                </div>

                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-red-700 opacity-0 transition-opacity group-hover:opacity-100 dark:text-rose-200">
                  View details
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>

              {/* Card Bottom Footer */}
              <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-500 dark:text-neutral-400">
                <span>Updated {updatedAt}</span>
                <span className="font-semibold text-slate-700 dark:text-neutral-300">
                  {item.percent}% of target
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Compatibility & Center Stock Modal */}
      <AnimatePresence>
        {activeSummary && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="blood-group-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs dark:bg-black/75"
              onClick={() => setActiveSummary(null)}
            />

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-[#160b0f]"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4 dark:border-neutral-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-700 text-base font-bold text-white shadow-xs dark:bg-rose-600">
                    {activeSummary.group}
                  </div>
                  <div>
                    <h3
                      id="blood-group-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-neutral-100"
                    >
                      {activeSummary.group} Blood Group Inventory &amp; Compatibility
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      {activeSummary.units} units across {activeSummary.centerCount}{' '}
                      {activeSummary.centerCount === 1 ? 'blood bank' : 'blood banks'} •{' '}
                      {activeSummary.percent}% of target ({activeSummary.target} units)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSummary(null)}
                  aria-label="Close compatibility modal"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
                {/* Compatibility Matrix */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 dark:border-neutral-800 dark:bg-black/35">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-400">
                      <Droplets className="h-3.5 w-3.5 text-red-700 dark:text-rose-400" aria-hidden="true" />
                      Can Donate RBC To
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {RBC_COMPATIBILITY[activeSummary.group].donateTo.map((g) => (
                        <span
                          key={g}
                          className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-bold text-red-800 dark:border-rose-500/35 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 dark:border-neutral-800 dark:bg-black/35">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-400">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      Can Receive RBC From
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {RBC_COMPATIBILITY[activeSummary.group].receiveFrom.map((g) => (
                        <span
                          key={g}
                          className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-200"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Connected Centers Holding This Group */}
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-400">
                    Centers Currently Stocking {activeSummary.group}
                  </p>
                  <div className="mt-2.5 space-y-2.5">
                    {activeSummary.entries.map(({ stock, bank }) => (
                      <div
                        key={stock.stock_id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-black/30"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-red-700 dark:text-rose-400" aria-hidden="true" />
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-neutral-100">
                              {bank.bank_name}
                            </p>
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-neutral-400">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            {bank.address}, {bank.city}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400">
                            {stock.component_type} • Expires {stock.expiry_date}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {stock.units_available} units
                          </span>
                          <a
                            href={getBankDirectionsUrl(bank)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200 dark:hover:bg-rose-950"
                          >
                            <Navigation className="h-3 w-3" aria-hidden="true" />
                            Directions
                          </a>
                          <a
                            href={`tel:${bank.phone}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 dark:bg-rose-600 dark:hover:bg-rose-500"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            Call
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-5 py-3.5 dark:border-neutral-800">
                <a
                  href="#network"
                  onClick={() => setActiveSummary(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200 dark:hover:bg-rose-950"
                >
                  Open Full Directory
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setActiveSummary(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
