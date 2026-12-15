import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Network,
  Sparkles,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { Card, CardSwap, type CardSwapHandle } from './ui/CardSwap';
import { FadeInView } from './ui/MotionPrimitives';

interface TrustPillar {
  number: string;
  tag: string;
  title: string;
  description: string;
  metric: string;
  image: string;
  icon: LucideIcon;
  accent: string;
}

const REDLINE_TRUST_PILLARS: readonly TrustPillar[] = [
  {
    number: '01',
    tag: 'DISCOVERY',
    title: 'Faster Blood Discovery',
    description:
      'Filter all eight blood groups at a glance to spot healthy reserves, low stock alerts, and critical shortages immediately.',
    metric: '8 ABO/Rh Groups • Real-Time Stock Tiers',
    image: '/images/capabilities/blood-stock.jpg',
    icon: Zap,
    accent: 'text-red-700 bg-red-50 border-red-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-500/40',
  },
  {
    number: '02',
    tag: 'NETWORK',
    title: 'Connected Blood Bank Network',
    description:
      'Browse registered regional blood banks by city and available blood group with direct click-to-call contact details.',
    metric: '10 Partner Centers Across 6 Cities',
    image: '/images/banks/hospital-3-nanavati.jpg',
    icon: Network,
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-500/40',
  },
  {
    number: '03',
    tag: 'TRANSPARENCY',
    title: 'Transparent Availability',
    description:
      'Every unit count reflects live inventory records and verified HIV, Hepatitis, and Malaria lab clearance timestamps.',
    metric: '182 Recorded Units • Verified Assay Logs',
    image: '/images/capabilities/lab-screening.jpg',
    icon: Eye,
    accent: 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-500/40',
  },
  {
    number: '04',
    tag: 'DISPATCH',
    title: 'Simplified Blood Requests',
    description:
      'Hospital teams and administrators coordinate High-priority requests, lab screening, and unit issuance in one unified ledger.',
    metric: 'High-Priority Triage • Audit Ledger',
    image: '/images/capabilities/emergency-dispatch.jpg',
    icon: ClipboardCheck,
    accent: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-500/40',
  },
];

export function RedlineTrustShowcase() {
  const { theme } = useTheme();
  const swapRef = useRef<CardSwapHandle | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section id="trust" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="relative isolate overflow-hidden rounded-2xl border border-red-200/75 bg-gradient-to-br from-white via-rose-50/30 to-[#faf9f6] p-6 shadow-xs sm:p-9 dark:border-neutral-800 dark:from-[#1a080d] dark:via-[#11090c] dark:to-[#080808]">
        {/* Ambient radial accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-red-100/50 blur-3xl dark:bg-rose-900/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-rose-100/40 blur-3xl dark:bg-red-950/20"
        />

        <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Heading + Interactive Pillar Index */}
          <div className="lg:col-span-5">
            <FadeInView>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-red-200/90 bg-white px-3 py-1 text-[11px] font-semibold text-red-800 shadow-2xs dark:border-rose-900/60 dark:bg-black/50 dark:text-rose-300">
                <Sparkles className="h-3.5 w-3.5 text-red-700 dark:text-rose-400" aria-hidden="true" />
                Platform Capabilities
              </div>

              <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-[28px] dark:text-neutral-100">
                Why People Trust Redline
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
                Designed to make donating blood approachable and finding urgent help simple for
                families, donors, and care teams. Drag or tap the stacked cards to inspect each
                pillar.
              </p>
            </FadeInView>

            {/* Interactive 01-04 Pillar Selector synced with CardSwap */}
            <div className="mt-6 space-y-2">
              {REDLINE_TRUST_PILLARS.map((pillar, idx) => {
                const isActive = idx === activeIndex;
                const Icon = pillar.icon;
                return (
                  <button
                    key={pillar.number}
                    type="button"
                    onClick={() => swapRef.current?.goTo(idx)}
                    aria-pressed={isActive}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      isActive
                        ? 'border-red-300 bg-white shadow-xs dark:border-rose-500/60 dark:bg-[#190d11]'
                        : 'border-slate-200/80 bg-white/60 hover:border-red-200 hover:bg-white dark:border-neutral-800/90 dark:bg-black/30 dark:hover:border-neutral-700 dark:hover:bg-neutral-900/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                          isActive
                            ? pillar.accent
                            : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <span className="block truncate text-xs font-bold text-slate-900 dark:text-neutral-100">
                          {pillar.title}
                        </span>
                        <span className="block truncate text-[11px] text-slate-500 dark:text-neutral-400">
                          {pillar.metric}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 font-mono text-xs font-bold ${
                        isActive
                          ? 'text-red-700 dark:text-rose-400'
                          : 'text-slate-400 dark:text-neutral-600'
                      }`}
                    >
                      {pillar.number}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Stack Controls */}
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => swapRef.current?.prev()}
                aria-label="Previous trust card"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-red-300 hover:text-red-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-rose-500/50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => swapRef.current?.next()}
                aria-label="Next trust card"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-red-300 hover:text-red-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-rose-500/50"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="ml-1 font-mono text-xs text-slate-500 dark:text-neutral-400">
                Pillar {REDLINE_TRUST_PILLARS[activeIndex]?.number} / 04 • Drag or click card
              </span>
            </div>
          </div>

          {/* Right Column: Interactive 3D CardSwap Spring Stack */}
          <div className="flex h-[380px] items-center justify-center sm:h-[430px] lg:col-span-7">
            <CardSwap
              ref={swapRef}
              width={440}
              height={320}
              cardDistance={46}
              verticalDistance={48}
              depth={85}
              skewAmount={5}
              visibleCards={4}
              delay={4200}
              autoplay
              pauseOnHover
              draggable
              speed={1}
              bounce={0.35}
              parallax={0.45}
              hoverSpread={0.12}
              dim={0.48}
              cardRadius={18}
              theme={theme}
              onChange={(frontIdx) => setActiveIndex(frontIdx)}
            >
              {REDLINE_TRUST_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <Card key={pillar.number}>
                    <div className="flex h-full flex-col justify-between p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${pillar.accent}`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="font-mono text-[11px] font-bold tracking-wider text-red-700 uppercase dark:text-rose-400">
                            {pillar.number} • {pillar.tag}
                          </span>
                        </div>
                        <span className="rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-neutral-800 dark:bg-black/50 dark:text-neutral-300">
                          Redline Verified
                        </span>
                      </div>

                      <div className="relative my-3 flex-1 overflow-hidden rounded-xl border border-slate-200/80 bg-neutral-900 dark:border-neutral-800">
                        <img
                          src={pillar.image}
                          alt={pillar.title}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
                        />
                        <span className="absolute right-3 bottom-2.5 left-3 text-xs font-semibold text-white">
                          {pillar.metric}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                          {pillar.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </CardSwap>
          </div>
        </div>
      </div>
    </section>
  );
}
