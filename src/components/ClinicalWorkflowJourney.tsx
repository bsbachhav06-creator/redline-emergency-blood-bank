import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Network,
  PhoneCall,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { FadeInView } from './ui/MotionPrimitives';

interface WorkflowStep {
  number: string;
  label: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: 'crimson' | 'rose' | 'amber' | 'emerald';
}

const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    number: '01',
    label: 'STEP 01',
    title: 'Blood Request Submitted',
    description: 'A patient or hospital submits a blood requirement.',
    icon: ClipboardList,
    accent: 'crimson',
  },
  {
    number: '02',
    label: 'STEP 02',
    title: 'Blood Availability Checked',
    description: 'The system checks the available blood group and inventory.',
    icon: Search,
    accent: 'crimson',
  },
  {
    number: '03',
    label: 'STEP 03',
    title: 'Blood Bank Matching',
    description: 'Relevant blood banks are identified based on blood group and location.',
    icon: Network,
    accent: 'rose',
  },
  {
    number: '04',
    label: 'STEP 04',
    title: 'Verification & Coordination',
    description: 'Request and availability details are coordinated through the platform.',
    icon: PhoneCall,
    accent: 'amber',
  },
  {
    number: '05',
    label: 'STEP 05',
    title: 'Request Fulfilment',
    description: 'The patient or hospital is connected with the appropriate blood bank.',
    icon: CheckCircle2,
    accent: 'emerald',
  },
];

const ACCENT_STYLES: Record<
  WorkflowStep['accent'],
  {
    activeCard: string;
    activeIcon: string;
    activeNumber: string;
    activeBadge: string;
    inactiveBadge: string;
    dotColor: string;
  }
> = {
  crimson: {
    activeCard:
      'border-red-300 bg-white shadow-[0_14px_34px_-12px_rgba(185,28,28,0.22)] dark:border-rose-500/65 dark:bg-[#161113] dark:shadow-[0_16px_38px_-14px_rgba(225,29,72,0.38)]',
    activeIcon:
      'bg-red-700 text-white shadow-[0_6px_18px_-4px_rgba(185,28,28,0.65)] dark:bg-rose-600',
    activeNumber: 'text-red-700 dark:text-rose-400',
    activeBadge:
      'border-red-200 bg-red-100 text-red-800 dark:border-rose-500/40 dark:bg-rose-950/80 dark:text-rose-300',
    inactiveBadge:
      'border-red-200/70 bg-red-50/70 text-red-700/80 dark:border-rose-900/45 dark:bg-rose-950/35 dark:text-rose-400/80',
    dotColor: 'bg-red-600 dark:bg-rose-400',
  },
  rose: {
    activeCard:
      'border-rose-300 bg-white shadow-[0_14px_34px_-12px_rgba(225,29,72,0.22)] dark:border-rose-500/65 dark:bg-[#161113] dark:shadow-[0_16px_38px_-14px_rgba(225,29,72,0.38)]',
    activeIcon:
      'bg-rose-600 text-white shadow-[0_6px_18px_-4px_rgba(225,29,72,0.65)] dark:bg-rose-500',
    activeNumber: 'text-rose-700 dark:text-rose-400',
    activeBadge:
      'border-rose-200 bg-rose-100 text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/80 dark:text-rose-300',
    inactiveBadge:
      'border-rose-200/70 bg-rose-50/70 text-rose-700/80 dark:border-rose-900/45 dark:bg-rose-950/35 dark:text-rose-400/80',
    dotColor: 'bg-rose-600 dark:bg-rose-400',
  },
  amber: {
    activeCard:
      'border-amber-300 bg-white shadow-[0_14px_34px_-12px_rgba(217,119,6,0.22)] dark:border-rose-500/55 dark:bg-[#171211] dark:shadow-[0_16px_38px_-14px_rgba(245,158,11,0.32)]',
    activeIcon:
      'bg-amber-500 text-white shadow-[0_6px_20px_-4px_rgba(245,158,11,0.7)] dark:bg-amber-500',
    activeNumber: 'text-amber-600 dark:text-amber-400',
    activeBadge:
      'border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/75 dark:text-amber-300',
    inactiveBadge:
      'border-amber-200/70 bg-amber-50/70 text-amber-700/80 dark:border-amber-900/45 dark:bg-amber-950/30 dark:text-amber-400/80',
    dotColor: 'bg-amber-500 dark:bg-amber-400',
  },
  emerald: {
    activeCard:
      'border-emerald-300 bg-white shadow-[0_14px_34px_-12px_rgba(16,185,129,0.22)] dark:border-emerald-500/60 dark:bg-[#101513] dark:shadow-[0_16px_38px_-14px_rgba(16,185,129,0.3)]',
    activeIcon:
      'bg-emerald-600 text-white shadow-[0_6px_18px_-4px_rgba(16,185,129,0.65)] dark:bg-emerald-500',
    activeNumber: 'text-emerald-700 dark:text-emerald-400',
    activeBadge:
      'border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/75 dark:text-emerald-300',
    inactiveBadge:
      'border-emerald-200/70 bg-emerald-50/70 text-emerald-700/80 dark:border-emerald-900/45 dark:bg-emerald-950/30 dark:text-emerald-400/80',
    dotColor: 'bg-emerald-600 dark:bg-emerald-400',
  },
};

export function ClinicalWorkflowJourney() {
  const prefersReducedMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState(3);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, paused]);

  const progressRatio = activeStep / (WORKFLOW_STEPS.length - 1);

  return (
    <section
      id="workflow"
      className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 sm:pt-11"
    >
      <div className="relative isolate overflow-hidden rounded-2xl border border-red-200/70 bg-gradient-to-br from-white via-rose-50/35 to-[#faf9f6] p-5 shadow-xs sm:p-8 dark:border-neutral-800 dark:from-[#17090d] dark:via-[#110a0c] dark:to-[#0a0a0a]">
        {/* Ambient crimson radial backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-red-100/50 blur-3xl dark:bg-rose-900/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-rose-100/40 blur-3xl dark:bg-red-950/25"
        />

        <FadeInView className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-red-200/90 bg-white px-3 py-1 text-[11px] font-semibold text-red-800 shadow-2xs dark:border-rose-900/60 dark:bg-neutral-900/90 dark:text-rose-300">
            <Activity className="h-3.5 w-3.5 text-red-600 dark:text-rose-400" aria-hidden="true" />
            Coordinated Clinical Workflow
          </div>

          <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-[28px] dark:text-neutral-100">
            A Simple Journey That Can Save Lives
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
            From the moment a request is shared to the moment blood reaches a patient, every step
            is guided with clinical precision.
          </p>
        </FadeInView>

        {/* Connected 5-Step Animated Pipeline */}
        <div
          className="relative mt-7"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Desktop Horizontal Connecting Rail aligned with icon centers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[38px] right-[10%] left-[10%] hidden h-[3px] overflow-hidden rounded-full bg-slate-200/85 lg:block dark:bg-neutral-800"
          >
            <motion.div
              className="h-full origin-left rounded-full bg-gradient-to-r from-red-600 via-rose-500 via-65% to-amber-500 dark:from-rose-600 dark:via-rose-400 dark:to-emerald-400"
              initial={false}
              animate={{ scaleX: Math.max(0.06, progressRatio) }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 180, damping: 24 }
              }
            />
          </div>

          <div className="relative grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((step, idx) => {
              const isActive = idx === activeStep;
              const isPassed = idx < activeStep;
              const Icon = step.icon;
              const styles = ACCENT_STYLES[step.accent];

              return (
                <motion.button
                  key={step.number}
                  type="button"
                  onMouseEnter={() => setActiveStep(idx)}
                  onFocus={() => setActiveStep(idx)}
                  onClick={() => setActiveStep(idx)}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { y: isActive ? -4 : 0 }
                  }
                  transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                  aria-pressed={isActive}
                  className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                    isActive
                      ? styles.activeCard
                      : 'border-slate-200/90 bg-white/80 hover:border-red-200 hover:bg-white dark:border-neutral-800/90 dark:bg-neutral-950/70 dark:hover:border-neutral-700 dark:hover:bg-neutral-900/80'
                  }`}
                >
                  <div>
                    {/* Icon + Step Number Row */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 ${
                          isActive
                            ? `border-transparent ${styles.activeIcon}`
                            : isPassed
                              ? 'border-red-200 bg-red-50 text-red-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>

                      <span
                        className={`font-mono text-lg font-bold tracking-tight transition-colors duration-200 ${
                          isActive
                            ? styles.activeNumber
                            : isPassed
                              ? 'text-red-400/75 dark:text-rose-400/50'
                              : 'text-slate-300 dark:text-neutral-700'
                        }`}
                      >
                        {step.number}
                      </span>
                    </div>

                    {/* Step Pill */}
                    <span
                      className={`mt-4 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase transition-colors ${
                        isActive ? styles.activeBadge : styles.inactiveBadge
                      }`}
                    >
                      {isActive && !prefersReducedMotion && (
                        <span
                          className={`h-1.5 w-1.5 animate-pulse rounded-full ${styles.dotColor}`}
                          aria-hidden="true"
                        />
                      )}
                      {step.label}
                    </span>

                    <h3 className="mt-2.5 text-sm font-bold leading-snug text-slate-900 dark:text-neutral-100">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
                      {step.description}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
