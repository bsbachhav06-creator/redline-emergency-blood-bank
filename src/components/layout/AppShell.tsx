import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Droplets,
  Home,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AuthUser } from '../../services/authService';
import type { SectionId } from '../../types/schema';
import { useTheme } from '../../hooks/useTheme';
import { EmergencyButton } from '../ui/EmergencyButton';
import { Plasma } from '../ui/Plasma';
import { ThemeToggle } from '../ui/ThemeToggle';

export interface NavItem {
  id: SectionId;
  label: string;
  group: string;
  icon: LucideIcon;
  badgeCount?: number;
}

interface AppShellProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  navItems: NavItem[];
  seedEnabled: boolean;
  onOpenSchemaAudit: () => void;
  onOpenEmergency: () => void;
  user: AuthUser | null;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  navItems,
  seedEnabled,
  onOpenSchemaAudit,
  onOpenEmergency,
  user,
  onLogout,
  children,
}: AppShellProps) {
  const { theme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const headerEase = [0.22, 1, 0.36, 1] as const;
  const groups = ['Core', 'Registry', 'Clinical & Stock', 'Administration'];
  const activeItem = navItems.find((n) => n.id === activeSection);
  const ActiveIcon = activeItem?.icon;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 6);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const handleSelectNavItem = (sectionId: SectionId) => {
    onSelectSection(sectionId);
    if (window.innerWidth < 1024) {
      setMenuOpen(false);
    }
  };

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 dark:border-neutral-800">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-800 text-white shadow-xs">
            <Droplets className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-neutral-100">
              Redline Emergency
            </span>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400">
              Blood Bank Admin
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {groups.map((group) => {
          const items = navItems.filter((item) => item.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-neutral-500">
                {group}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeSection;
                  return (
                    <li key={item.id} className="sidebar-stagger-item">
                      <motion.div whileHover={{ x: 3 }} transition={{ duration: 0.14 }}>
                        <Link
                          to={`/app/${item.id}`}
                          onClick={() => handleSelectNavItem(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`relative flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                            isActive
                              ? 'text-red-900 dark:text-red-200'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-neutral-400 dark:hover:bg-neutral-800/70 dark:hover:text-neutral-100'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="sidebar-active-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-lg border border-red-200/80 bg-red-50/90 dark:border-red-900/70 dark:bg-red-950/60"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 ${isActive ? 'text-red-700 dark:text-red-400' : 'text-slate-400 dark:text-neutral-500'}`}
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                          </span>
                          {item.badgeCount !== undefined && (
                            <span
                              className={`relative z-10 rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                                isActive
                                  ? 'bg-red-100 font-semibold text-red-800 dark:bg-red-900/60 dark:text-red-200'
                                  : 'bg-slate-100 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400'
                              }`}
                            >
                              {item.badgeCount}
                            </span>
                          )}
                        </Link>
                      </motion.div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-slate-200 p-3 dark:border-neutral-800">
        <button
          type="button"
          onClick={onOpenSchemaAudit}
          className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-neutral-800 dark:bg-neutral-800/60 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
          <div>
            <span className="block font-semibold text-slate-900 dark:text-neutral-100">Schema Audit &amp; Notes</span>
            <span className="block text-[11px] text-slate-500 dark:text-neutral-400">MySQL contract &amp; assumptions</span>
          </div>
        </button>

        {user && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-neutral-100">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500 dark:text-neutral-400">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-800 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-900"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-[#faf9f6] text-slate-900 dark:bg-[#080808] dark:text-neutral-100">
      {/* Interactive WebGL Plasma Background */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <Plasma
          color={theme === 'dark' ? '#e11d48' : '#b91c1c'}
          lightMode={theme !== 'dark'}
          opacity={theme === 'dark' ? 0.36 : 0.2}
          speed={0.8}
          scale={1.05}
          fade={0.35}
          mouseInteractive
        />
      </div>

      {/* Collapsible Sidebar (hidden by default until Menu is clicked) */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="sidebar-backdrop"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18, ease: headerEase }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px] lg:hidden dark:bg-black/60"
              aria-hidden="true"
            />
            <motion.aside
              id="console-sidebar"
              key="console-sidebar"
              initial={prefersReducedMotion ? false : { opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, x: -24 }}
              transition={{ duration: 0.2, ease: headerEase }}
              className="fixed inset-y-0 left-0 z-50 h-screen w-64 shrink-0 border-r border-slate-200 bg-white shadow-xl lg:sticky lg:top-0 lg:z-20 lg:shadow-none dark:border-neutral-800 dark:bg-neutral-900"
            >
              {renderNavContent()}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header
          className={`sticky top-0 z-30 border-b transition-[box-shadow,border-color,background-color] duration-200 backdrop-blur-xs ${
            scrolled
              ? 'border-slate-200 bg-white/98 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:border-neutral-800 dark:bg-neutral-900/98 dark:shadow-[0_4px_16px_-6px_rgba(0,0,0,0.45)]'
              : 'border-slate-200/90 bg-white/95 dark:border-neutral-800/90 dark:bg-neutral-900/95'
          }`}
        >
          <div className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-controls="console-sidebar"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.97] ${
                  menuOpen
                    ? 'border-red-200 bg-red-50/80 text-red-900 hover:bg-red-100/70 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-200 dark:hover:bg-red-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-white'
                }`}
              >
                {menuOpen ? (
                  <>
                    <PanelLeftClose className="h-4 w-4 text-red-700 dark:text-red-400" aria-hidden="true" />
                    <span>Close Menu</span>
                  </>
                ) : (
                  <>
                    <PanelLeftOpen className="h-4 w-4 text-slate-500 dark:text-neutral-400" aria-hidden="true" />
                    <span>Menu</span>
                  </>
                )}
              </button>

              {ActiveIcon && (
                <div className="hidden h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200/90 bg-slate-50/80 text-red-700 sm:flex dark:border-neutral-800 dark:bg-neutral-800/80 dark:text-red-400">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={activeSection}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -5 }}
                      transition={{ duration: 0.16, ease: headerEase }}
                      className="flex items-center justify-center"
                    >
                      <ActiveIcon className="h-4 w-4" aria-hidden="true" />
                    </motion.span>
                  </AnimatePresence>
                </div>
              )}

              <div>
                <div className="overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.h1
                      key={activeSection}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 7 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -7 }}
                      transition={{ duration: 0.18, ease: headerEase }}
                      className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg dark:text-neutral-100"
                    >
                      {activeItem?.label ?? 'Dashboard'}
                    </motion.h1>
                  </AnimatePresence>
                </div>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Blood Bank Management System • Schema-aligned console
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <EmergencyButton onClick={onOpenEmergency} />
              <ThemeToggle />

              <motion.div
                whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.14, ease: headerEase }}
              >
                <Link
                  to="/"
                  className="group inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-[color,border-color,background-color,box-shadow] duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 hover:shadow-xs dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-white"
                  title="Landing page"
                >
                  <Home
                    className="h-3.5 w-3.5 text-slate-500 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:text-red-700 dark:text-neutral-400 dark:group-hover:text-red-400"
                    aria-hidden="true"
                  />
                  <span>Home</span>
                </Link>
              </motion.div>
            </div>

            {!prefersReducedMotion && (
              <motion.div
                key={`hairline-${activeSection}`}
                aria-hidden="true"
                initial={{ scaleX: 0, opacity: 0.85 }}
                animate={{ scaleX: 1, opacity: 0 }}
                transition={{ duration: 0.52, ease: headerEase }}
                style={{ transformOrigin: 'left center' }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-red-700/75 dark:bg-red-500/80"
              />
            )}
          </div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.28, ease: headerEase }}
            className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/90 px-4 py-1.5 text-[11px] text-slate-600 sm:px-6 dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-400"
          >
            <span className="h-3 w-0.5 shrink-0 rounded-full bg-red-700/60 dark:bg-red-500/70" aria-hidden="true" />
            <span>
              {seedEnabled
                ? 'Seed Mode active: Sample dates come from the supplied SQL inserts and are not treated as live timestamps. UI records do not imply medical eligibility.'
                : 'Live Backend Mode active: Displaying records returned by your configured REST API. UI records do not replace accredited clinical clearance.'}
            </span>
          </motion.div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
