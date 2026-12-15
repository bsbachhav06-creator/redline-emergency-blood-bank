import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import {
  ArrowRight,
  Droplets,
  Lock,
  LogOut,
  Quote,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmergencyCaseModal } from '../components/EmergencyCaseModal';
import { BloodBankNetworkDirectory } from '../components/BloodBankNetworkDirectory';
import { ClinicalLifecycleDeck } from '../components/ClinicalLifecycleDeck';
import { ClinicalWorkflowJourney } from '../components/ClinicalWorkflowJourney';
import { FindBloodInventory } from '../components/FindBloodInventory';
import { RedlineTrustShowcase } from '../components/RedlineTrustShowcase';
import {
  FadeInView,
  PulseBeacon,
  StaggerGrid,
  StaggerItem,
} from '../components/ui/MotionPrimitives';
import { CircularCarousel } from '../components/ui/CircularCarousel';
import { EmergencyButton } from '../components/ui/EmergencyButton';
import { MaskedHeading } from '../components/ui/MaskedHeading';
import { Plasma } from '../components/ui/Plasma';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { CAPABILITY_CAROUSEL_ITEMS } from '../data/capabilityCards';
import { useTheme } from '../hooks/useTheme';
import { BLOOD_GROUPS } from '../types/schema';

const MOTIVATIONAL_QUOTES = [
  {
    quote:
      'A single pint can save three lives; a single gesture can create a million tomorrows.',
    author: 'Blood Donor Creed',
    tag: 'Life-Saving Impact',
  },
  {
    quote:
      'Heroes do not always wear capes—sometimes they roll up a sleeve when seconds matter most.',
    author: 'Emergency Response Network',
    tag: 'Everyday Courage',
  },
  {
    quote:
      'The blood you donate gives someone another birthday, another embrace, and another chance.',
    author: 'Lifesavers Coalition',
    tag: 'Humanity First',
  },
  {
    quote:
      'Every drop tracked with precision is a promise kept to a hospital bed waiting in hope.',
    author: 'Redline Emergency Mission',
    tag: 'Precision & Care',
  },
] as const;

const MARQUEE_ITEMS = [
  'Donate Blood, Save Three Lives',
  'Every Second Counts in Emergency Dispatch',
  '12 Relational Clinical Modules',
  'Safe Screening & Transparent Inventory',
  'Be the Reason Someone Sees Tomorrow',
] as const;

const HERO_TEXT_TEXTURE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="48%" stop-color="#1e293b"/>
      <stop offset="72%" stop-color="#991b1b"/>
      <stop offset="100%" stop-color="#b91c1c"/>
    </linearGradient>
    <radialGradient id="glow1" cx="72%" cy="68%" r="48%">
      <stop offset="0%" stop-color="#dc2626" stop-opacity="0.9"/>
      <stop offset="60%" stop-color="#991b1b" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="22%" cy="28%" r="42%">
      <stop offset="0%" stop-color="#334155" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="400" fill="url(#base)"/>
  <rect width="1200" height="400" fill="url(#glow1)"/>
  <rect width="1200" height="400" fill="url(#glow2)"/>
  <path d="M0 245 Q280 185 560 250 T1200 220 L1200 400 L0 400 Z" fill="#991b1b" fill-opacity="0.45"/>
  <path d="M0 295 Q340 240 680 300 T1200 275 L1200 400 L0 400 Z" fill="#7f1d1d" fill-opacity="0.5"/>
</svg>`)}`;

const HERO_TEXT_TEXTURE_DARK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="50%" stop-color="#ffe4e6"/>
      <stop offset="78%" stop-color="#fda4af"/>
      <stop offset="100%" stop-color="#fb7185"/>
    </linearGradient>
    <radialGradient id="glow1" cx="72%" cy="68%" r="48%">
      <stop offset="0%" stop-color="#fb7185" stop-opacity="0.85"/>
      <stop offset="60%" stop-color="#f43f5e" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#f8fafc" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="400" fill="url(#base)"/>
  <rect width="1200" height="400" fill="url(#glow1)"/>
</svg>`)}`;

export function LandingPage() {
  const { isAuthenticated, user, logout } = useAuth();
  const { theme } = useTheme();

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  const currentQuote = MOTIVATIONAL_QUOTES[quoteIdx];

  return (
    <div className="flex min-h-screen flex-col bg-[#faf9f6] text-slate-900 dark:bg-[#080808] dark:text-neutral-100">
      {/* Top Navigation + Scroll Progress */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-neutral-800 dark:bg-neutral-900/95"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link to="/" className="group flex items-center gap-3">
            <motion.div
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={{ scale: 1.1, rotate: -6 }}
              whileTap={{ scale: 0.94 }}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-800 text-white shadow-xs"
            >
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </motion.div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-neutral-100">
                Redline Emergency
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                Blood Bank Management System
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-4 text-sm font-medium whitespace-nowrap text-slate-600 md:flex lg:gap-6 dark:text-neutral-300"
            aria-label="Landing navigation"
          >
            <a href="#motivation" className="transition-colors hover:text-red-800 dark:hover:text-red-400">
              Mission
            </a>
            <a href="#workflow" className="transition-colors hover:text-red-800 dark:hover:text-red-400">
              Workflow
            </a>
            <a href="#capabilities" className="transition-colors hover:text-red-800 dark:hover:text-red-400">
              Capabilities
            </a>
            <a href="#lifecycle" className="transition-colors hover:text-red-800 dark:hover:text-red-400">
              Lifecycle
            </a>
            <a href="#network" className="transition-colors hover:text-red-800 dark:hover:text-red-400">
              Blood Banks
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <EmergencyButton onClick={() => setEmergencyOpen(true)} />
            <ThemeToggle />

            {isAuthenticated ? (
              <>
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/app/overview"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-900"
                  >
                    Open Console
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </motion.div>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 dark:border dark:border-neutral-700 dark:bg-neutral-800 dark:hover:bg-neutral-700"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </motion.button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:text-red-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-red-800 dark:hover:text-red-400"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Register
                  </Link>
                </motion.div>
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-900"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign In
                  </Link>
                </motion.div>
              </div>
            )}
          </div>
        </div>
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress }}
          className="h-0.5 origin-left bg-red-700"
        />
      </motion.header>

      <main className="relative z-0 flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-white dark:border-neutral-800 dark:bg-[#0e0e0e]">
          <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
            <Plasma
              color={theme === 'dark' ? '#e11d48' : '#b91c1c'}
              lightMode={theme !== 'dark'}
              opacity={theme === 'dark' ? 0.42 : 0.24}
              speed={0.85}
              scale={1.05}
              fade={0.35}
              mouseInteractive
            />
          </div>
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, 24, -12, 0], y: [0, -18, 12, 0], scale: [1, 1.08, 0.96, 1] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-red-100/70 blur-3xl dark:bg-red-950/35"
          />
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, -20, 14, 0], y: [0, 16, -12, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-rose-100/60 blur-3xl dark:bg-rose-950/30"
          />

          <div className="relative z-10 mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-12 lg:items-center lg:py-11">
            <StaggerGrid className="lg:col-span-7">
              <StaggerItem>
                <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800 shadow-2xs dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300">
                  <PulseBeacon className="bg-red-700 dark:bg-red-400" />
                  Clinical Operations &amp; Inventory Administration
                </div>
              </StaggerItem>

              <StaggerItem>
                <MaskedHeading
                  key={theme}
                  tag="h1"
                  text="Coordinated blood bank operations, ready for emergency dispatch."
                  src={theme === 'dark' ? HERO_TEXT_TEXTURE_DARK : HERO_TEXT_TEXTURE}
                  align="left"
                  weight={700}
                  tracking={-0.025}
                  lineHeight={1.12}
                  preserveFontSize
                  reveal="rise"
                  trigger="mount"
                  duration={1.05}
                  stagger={0.08}
                  fillScale={1.25}
                  parallax={24}
                  drift={16}
                  hoverZoom={0.08}
                  className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white"
                />
              </StaggerItem>

              <StaggerItem>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-neutral-300">
                  Redline Emergency unifies donor registries, partner hospitals, stock batches,
                  blood requests, screening records, and transaction logs in a single schema-aligned
                  workspace.
                </p>
              </StaggerItem>

              <StaggerItem>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      to={isAuthenticated ? '/app/overview' : '/login'}
                      className="group inline-flex items-center gap-2 rounded-lg bg-red-800 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-900"
                    >
                      {isAuthenticated ? `Continue as ${user?.name ?? 'Admin'}` : 'Sign In to Console'}
                      <motion.span
                        animate={{ x: [0, 4, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="inline-flex"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </motion.span>
                    </Link>
                  </motion.div>
                  {!isAuthenticated && (
                    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                      <Link
                        to="/register"
                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-950"
                      >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        Register
                      </Link>
                    </motion.div>
                  )}
                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                    <a
                      href="#find-blood"
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:border-red-300 hover:bg-red-50/70 dark:border-rose-500/35 dark:bg-[#230c14]/90 dark:text-white dark:hover:border-rose-400/60 dark:hover:bg-[#2d101a]"
                    >
                      <Droplets className="h-4 w-4 text-red-700 dark:text-rose-400" aria-hidden="true" />
                      Find Blood
                    </a>
                  </motion.div>
                </div>
              </StaggerItem>
            </StaggerGrid>

            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 22, delay: 0.15 }}
              className="lg:col-span-5"
            >
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-2xl border border-slate-200 bg-slate-50/90 p-5 shadow-md sm:p-6 dark:border-neutral-800 dark:bg-neutral-900/95"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-neutral-800">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-red-700 uppercase dark:text-red-400">
                      System Coverage
                    </p>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                      8 Blood Groups • 12 Relational Entities
                    </h2>
                  </div>
                  <motion.div
                    animate={{ scale: [1, 1.18, 1], y: [0, -2, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-400"
                  >
                    <Droplets className="h-5 w-5" aria-hidden="true" />
                  </motion.div>
                </div>

                {/* Live Animated Heartbeat / ECG Trace */}
                <div className="mt-3 overflow-hidden rounded-lg border border-red-100 bg-white px-3 py-2 dark:border-neutral-800 dark:bg-neutral-950">
                  <div className="mb-1 flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-neutral-500">
                    <span>Emergency Dispatch Pulse</span>
                    <span className="flex items-center gap-1 text-red-700 dark:text-red-400">
                      <PulseBeacon className="bg-red-600 dark:bg-red-400" />
                      Active
                    </span>
                  </div>
                  <svg viewBox="0 0 320 44" className="h-9 w-full" aria-hidden="true">
                    <path
                      d="M0 24 L65 24 L78 24 L86 12 L94 34 L104 6 L114 38 L122 24 L185 24 L198 24 L206 14 L214 32 L223 8 L233 36 L241 24 L320 24"
                      fill="none"
                      stroke={theme === 'dark' ? '#450a0a' : '#fee2e2'}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <motion.path
                      d="M0 24 L65 24 L78 24 L86 12 L94 34 L104 6 L114 38 L122 24 L185 24 L198 24 L206 14 L214 32 L223 8 L233 36 L241 24 L320 24"
                      fill="none"
                      stroke={theme === 'dark' ? '#f87171' : '#991b1b'}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, pathOffset: 0 }}
                      animate={{ pathLength: [0.15, 0.45, 0.15], pathOffset: [0, 0.85, 0] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  </svg>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2.5">
                  {BLOOD_GROUPS.map((group, idx) => (
                    <motion.div
                      key={group}
                      initial={{ opacity: 0, scale: 0.75, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{
                        type: 'spring',
                        stiffness: 320,
                        damping: 20,
                        delay: 0.25 + idx * 0.055,
                      }}
                      whileHover={{ y: -4, scale: 1.07 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex cursor-default items-center justify-center rounded-lg border border-red-200/80 bg-white py-2.5 text-sm font-bold text-red-800 shadow-2xs transition-colors hover:border-red-400 hover:bg-red-50 dark:border-red-900/60 dark:bg-neutral-800 dark:text-red-300 dark:hover:border-red-700 dark:hover:bg-red-950/60"
                    >
                      {group}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Continuous Kinetic Marquee Ribbon */}
        <div className="overflow-hidden border-b border-red-900/20 bg-red-900 py-2.5 text-white dark:border-red-950 dark:bg-red-950">
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            className="flex w-max items-center gap-8 whitespace-nowrap"
          >
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((text, idx) => (
              <span key={`${text}-${idx}`} className="inline-flex items-center gap-3 text-xs font-semibold tracking-wide text-red-50 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-red-300" aria-hidden="true" />
                {text}
              </span>
            ))}
          </motion.div>
        </div>

        {/* Motivational Quotes Section with 3D Flip + Expanding Ripple Emblem */}
        <section id="motivation" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10">
          <FadeInView>
            <div className="relative overflow-hidden rounded-2xl border border-red-200/80 bg-gradient-to-br from-white via-red-50/35 to-rose-50/50 p-5 shadow-xs sm:p-7 dark:border-red-900/60 dark:from-neutral-900 dark:via-red-950/20 dark:to-neutral-900">
              {/* Concentric Expanding Ripple Rings */}
              <div className="pointer-events-none absolute -top-10 -right-10 flex h-44 w-44 items-center justify-center opacity-50 dark:opacity-35" aria-hidden="true">
                {[0, 1, 2].map((ring) => (
                  <motion.span
                    key={ring}
                    animate={{ scale: [0.4, 1.5], opacity: [0.55, 0] }}
                    transition={{
                      duration: 3.6,
                      delay: ring * 1.2,
                      repeat: Infinity,
                      ease: 'easeOut',
                    }}
                    className="absolute h-36 w-36 rounded-full border border-red-300 dark:border-red-700"
                  />
                ))}
              </div>

              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4 sm:gap-5">
                  <motion.div
                    animate={{ rotate: [0, -6, 6, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-800 text-white shadow-sm"
                  >
                    <Quote className="h-5 w-5" aria-hidden="true" />
                  </motion.div>

                  <div className="min-w-0 flex-1" style={{ perspective: '900px' }}>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={quoteIdx}
                        initial={{ opacity: 0, rotateX: 28, y: 16, scale: 0.98 }}
                        animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                        exit={{ opacity: 0, rotateX: -28, y: -16, scale: 0.98 }}
                        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300">
                          {currentQuote.tag}
                        </span>
                        <blockquote className="mt-3 text-lg font-semibold leading-snug text-slate-900 sm:text-xl dark:text-neutral-100">
                          “{currentQuote.quote}”
                        </blockquote>
                        <p className="mt-2 text-xs font-medium text-slate-600 dark:text-neutral-400">
                          — {currentQuote.author}
                        </p>
                      </motion.div>
                    </AnimatePresence>

                    {/* Auto-rotation progress bar */}
                    <div className="mt-4 h-1 w-40 overflow-hidden rounded-full bg-red-100 dark:bg-red-950" aria-hidden="true">
                      <motion.div
                        key={`progress-${quoteIdx}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 5.5, ease: 'linear' }}
                        className="h-full origin-left bg-red-700 dark:bg-red-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Quote Indicator Dots */}
                <div className="flex shrink-0 items-center gap-1.5 self-end lg:self-center">
                  {MOTIVATIONAL_QUOTES.map((q, idx) => (
                    <button
                      key={q.tag}
                      type="button"
                      onClick={() => setQuoteIdx(idx)}
                      aria-label={`Show quote ${idx + 1}: ${q.tag}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === quoteIdx
                          ? 'w-6 bg-red-800 dark:bg-red-500'
                          : 'w-2 bg-red-200 hover:bg-red-300 dark:bg-red-950 dark:hover:bg-red-800'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </FadeInView>
        </section>

        {/* Coordinated Clinical Workflow — 5-Step Journey */}
        <ClinicalWorkflowJourney />

        {/* Capabilities — Interactive 3D Panorama Carousel */}
        <section id="capabilities" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-11">
          <FadeInView className="max-w-2xl">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-neutral-100">
              Built for operational clarity
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-neutral-400">
              Every workflow preserves referential relationships across donors, blood banks,
              hospitals, and clinical screening logs. Drag, scroll, or click cards in 3D.
            </p>
          </FadeInView>

          <div className="mt-5 h-[360px] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white via-[#faf9f6] to-[#f4f2ec] shadow-xs sm:h-[400px] dark:border-neutral-800 dark:from-neutral-900 dark:via-[#0e0e0e] dark:to-[#080808]">
            <CircularCarousel
              items={CAPABILITY_CAROUSEL_ITEMS}
              preset="panorama"
              intro="rise"
              cardWidth={240}
              aspectRatio={1}
              gap={26}
              autoplay="drift"
              speed={12}
              pauseOnHover
              focusOnClick
              captions
              fadeColor={theme === 'dark' ? '#080808' : '#faf9f6'}
              innerShade={0.22}
              cornerRadius={14}
            />
          </div>
        </section>

        {/* End-to-End Clinical Dispatch Lifecycle — 3D Depth Stack Carousel */}
        <section id="lifecycle" className="mx-auto max-w-7xl px-4 pb-9 sm:px-6 sm:pb-12">
          <FadeInView className="max-w-2xl">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-neutral-100">
              End-to-End Clinical Dispatch Lifecycle
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-neutral-400">
              Drag, scroll, or step through every stage in 3D depth — from donor intake to verified hospital transfusion.
            </p>
          </FadeInView>

          <ClinicalLifecycleDeck isAuthenticated={isAuthenticated} />
        </section>

        {/* Hospitals and Blood Banks Network Directory */}
        <BloodBankNetworkDirectory />

        {/* Live Network Inventory — Find the Blood You Need */}
        <FindBloodInventory />

        {/* Why People Trust Redline — Interactive CardSwap Showcase */}
        <RedlineTrustShowcase />
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 dark:text-neutral-400">
          <p>
            Redline Emergency Blood Bank Management System • Clinical records shown do not replace
            accredited laboratory medical clearance.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/login" className="font-medium text-slate-700 hover:text-red-800 dark:text-neutral-300 dark:hover:text-red-400">
              Sign In
            </Link>
            <Link to="/app/overview" className="font-medium text-slate-700 hover:text-red-800 dark:text-neutral-300 dark:hover:text-red-400">
              Console
            </Link>
          </div>
        </div>
      </footer>

      {emergencyOpen && (
        <EmergencyCaseModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
      )}
    </div>
  );
}
