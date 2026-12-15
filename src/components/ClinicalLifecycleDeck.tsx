import {
  ArrowLeftRight,
  ArrowUpRight,
  ClipboardList,
  Droplets,
  FlaskConical,
  HeartHandshake,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
import { DepthCarousel } from './ui/DepthCarousel';

interface LifecycleStage {
  step: string;
  tag: string;
  title: string;
  description: string;
  routeSlug: string;
  to: string;
  icon: LucideIcon;
}

const LIFECYCLE_STAGES: readonly LifecycleStage[] = [
  {
    step: '01',
    tag: 'INTAKE',
    title: 'Donor Intake & Screening',
    description:
      'Verified donor demographics, ABO/Rh records, and scheduled collection appointments.',
    routeSlug: 'donors',
    to: '/app/donors',
    icon: HeartHandshake,
  },
  {
    step: '02',
    tag: 'LAB',
    title: 'Infectious Screening',
    description:
      'HIV, Hepatitis, and Malaria assay logs cleared before any unit enters active blood bank inventory.',
    routeSlug: 'blood-tests',
    to: '/app/blood-tests',
    icon: FlaskConical,
  },
  {
    step: '03',
    tag: 'COLD CHAIN',
    title: 'Component Storage',
    description:
      'Whole Blood, Plasma, Platelets, and RBC unit tracking by storage bank and expiry date.',
    routeSlug: 'blood-stock',
    to: '/app/blood-stock',
    icon: Droplets,
  },
  {
    step: '04',
    tag: 'TRIAGE',
    title: 'Emergency Requests',
    description:
      'High & Low urgency hospital blood requests prioritized for immediate clinical dispatch.',
    routeSlug: 'requests',
    to: '/app/requests',
    icon: ClipboardList,
  },
  {
    step: '05',
    tag: 'TRACEABILITY',
    title: 'Dispatch & Audit Log',
    description:
      'End-to-end unit traceability across blood banks, cross-bank transfers, and recipient wards.',
    routeSlug: 'transactions',
    to: '/app/transactions',
    icon: ArrowLeftRight,
  },
];

interface ClinicalLifecycleDeckProps {
  isAuthenticated: boolean;
}

export function ClinicalLifecycleDeck({ isAuthenticated }: ClinicalLifecycleDeckProps) {
  const { theme } = useTheme();

  return (
    <div className="relative isolate z-0 mt-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white via-[#faf9f6] to-[#f4f1ea] shadow-xs dark:border-neutral-800 dark:from-[#121212] dark:via-[#0d0d0d] dark:to-[#080808]">
      {/* Subtle atmospheric top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-3/4 rounded-full bg-red-100/45 blur-3xl dark:bg-rose-900/20"
      />

      <div className="relative h-[430px] w-full sm:h-[460px]">
        <DepthCarousel
          items={LIFECYCLE_STAGES}
          getKey={(item) => item.step}
          cardWidth={310}
          cardHeight={330}
          radius={18}
          tint={theme === 'dark' ? '#080808' : '#e5e2da'}
          depth={210}
          spread={105}
          tilt={22}
          tiltDirection="right"
          perspective={1400}
          visibleCards={4}
          falloff={0.18}
          blur={4}
          duration={680}
          autoplay
          autoplayDelay={3800}
          loop
          showControls
          showIndicators
          ariaLabel="Clinical dispatch lifecycle 3D depth carousel"
          renderCard={(stage, _idx, isActive) => {
            const Icon = stage.icon;
            return (
              <div className="flex h-full w-full flex-col justify-between p-6 text-left">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[11px] font-semibold tracking-wider uppercase ${
                        isActive
                          ? 'text-red-700 dark:text-rose-400'
                          : 'text-red-600/80 dark:text-rose-400/75'
                      }`}
                    >
                      {stage.step} / {stage.tag}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                        isActive
                          ? 'border-red-200 bg-red-50 text-red-700 dark:border-rose-500/45 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="mt-6 text-lg font-bold leading-snug text-slate-900 dark:text-neutral-100">
                    {stage.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-neutral-400">
                    {stage.description}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3.5 dark:border-neutral-800/90">
                  <Link
                    to={isAuthenticated ? stage.to : '/login'}
                    tabIndex={isActive ? 0 : -1}
                    onClick={(e) => e.stopPropagation()}
                    className="group inline-flex w-full items-center justify-between font-mono text-xs font-semibold text-red-700 transition-colors hover:text-red-900 dark:text-rose-400 dark:hover:text-rose-300"
                  >
                    <span>{stage.routeSlug}</span>
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
