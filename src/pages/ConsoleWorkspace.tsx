import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Building2,
  CalendarClock,
  ClipboardList,
  Droplets,
  FlaskConical,
  HeartHandshake,
  LayoutDashboard,
  Stethoscope,
  UserCheck,
  Users,
  Warehouse,
} from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AppShell, type NavItem } from '../components/layout/AppShell';
import { EmergencyCaseModal } from '../components/EmergencyCaseModal';
import { AnimatedPage } from '../components/ui/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { bloodBankService } from '../services/bloodBankService';
import type { EntityDatabase, SectionId } from '../types/schema';
import { createEmptyDatabase } from '../utils/emptyDatabase';
import { NotFoundPage } from './NotFoundPage';

const DashboardOverview = lazy(() =>
  import('./DashboardOverview').then((m) => ({ default: m.DashboardOverview })),
);
const EntitySectionPage = lazy(() =>
  import('./EntitySectionPage').then((m) => ({ default: m.EntitySectionPage })),
);
const SchemaAuditModal = lazy(() =>
  import('../components/SchemaAuditModal').then((m) => ({ default: m.SchemaAuditModal })),
);

const VALID_SECTIONS: readonly SectionId[] = [
  'overview',
  'donors',
  'recipients',
  'hospitals',
  'blood-banks',
  'blood-stock',
  'donations',
  'requests',
  'transactions',
  'blood-tests',
  'doctors',
  'staff',
  'appointments',
];

function isValidSection(value: string | undefined): value is SectionId {
  return Boolean(value && VALID_SECTIONS.includes(value as SectionId));
}

interface RouteFilterState {
  filter?: Record<string, string>;
}

function SectionLoadingFallback() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading section">
      <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
        <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
        <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
      </div>
    </div>
  );
}

export function ConsoleWorkspace() {
  const { section } = useParams<{ section: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const routeState = (location.state as RouteFilterState | null) ?? null;
  const prefillFilter = routeState?.filter;

  // Initialize strictly empty so zero mock/seed data ever appears when seed mode is disabled.
  const [db, setDb] = useState<EntityDatabase>(() => createEmptyDatabase());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const snapshot = await bloodBankService.getSnapshot();
      setDb(snapshot);
    } catch (err) {
      setDb(createEmptyDatabase());
      setError(err instanceof Error ? err.message : 'Unable to load blood bank records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    bloodBankService
      .getSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setDb(snapshot);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setDb(createEmptyDatabase());
        setError(err instanceof Error ? err.message : 'Unable to load blood bank records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleNavigate = useCallback(
    (targetSection: SectionId, filter?: Record<string, string>) => {
      navigate(`/app/${targetSection}`, {
        state: filter ? { filter } : undefined,
      });
    },
    [navigate],
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navItems: NavItem[] = useMemo(
    () => [
      { id: 'overview', label: 'Overview', group: 'Core', icon: LayoutDashboard },
      { id: 'donors', label: 'Donors', group: 'Registry', icon: HeartHandshake, badgeCount: db.donors.length },
      { id: 'recipients', label: 'Recipients', group: 'Registry', icon: UserCheck, badgeCount: db.recipients.length },
      { id: 'hospitals', label: 'Hospitals', group: 'Registry', icon: Building2, badgeCount: db.hospitals.length },
      { id: 'blood-banks', label: 'Blood Banks', group: 'Registry', icon: Warehouse, badgeCount: db.bloodBanks.length },
      { id: 'blood-stock', label: 'Blood Inventory', group: 'Clinical & Stock', icon: Droplets, badgeCount: db.bloodStock.length },
      { id: 'donations', label: 'Donations', group: 'Clinical & Stock', icon: Activity, badgeCount: db.donations.length },
      { id: 'requests', label: 'Blood Requests', group: 'Clinical & Stock', icon: ClipboardList, badgeCount: db.requests.length },
      { id: 'transactions', label: 'Transactions', group: 'Clinical & Stock', icon: ArrowLeftRight, badgeCount: db.transactions.length },
      { id: 'blood-tests', label: 'Blood Tests', group: 'Clinical & Stock', icon: FlaskConical, badgeCount: db.bloodTests.length },
      { id: 'doctors', label: 'Doctors', group: 'Administration', icon: Stethoscope, badgeCount: db.doctors.length },
      { id: 'staff', label: 'Staff', group: 'Administration', icon: Users, badgeCount: db.staff.length },
      { id: 'appointments', label: 'Appointments', group: 'Administration', icon: CalendarClock, badgeCount: db.appointments.length },
    ],
    [db],
  );

  if (!isValidSection(section)) {
    return <NotFoundPage />;
  }

  const serviceConfig = bloodBankService.getConfig();

  return (
    <>
      <AppShell
        activeSection={section}
        onSelectSection={(s) => handleNavigate(s)}
        navItems={navItems}
        seedEnabled={serviceConfig.seedEnabled}
        onOpenSchemaAudit={() => setAuditOpen(true)}
        onOpenEmergency={() => setEmergencyOpen(true)}
        user={user}
        onLogout={() => void handleLogout()}
      >
        <AnimatedPage pageKey={section}>
          <Suspense fallback={<SectionLoadingFallback />}>
            {section === 'overview' ? (
              <DashboardOverview
                db={db}
                loading={loading}
                error={error}
                onRetry={() => void loadSnapshot()}
                onNavigate={handleNavigate}
              />
            ) : (
              <EntitySectionPage
                key={`${section}-${JSON.stringify(prefillFilter ?? {})}`}
                section={section}
                db={db}
                loading={loading}
                error={error}
                initialFilters={prefillFilter}
                onRefresh={loadSnapshot}
                onNavigate={handleNavigate}
              />
            )}
          </Suspense>
        </AnimatedPage>
      </AppShell>

      {auditOpen && (
        <Suspense fallback={null}>
          <SchemaAuditModal open={auditOpen} onClose={() => setAuditOpen(false)} />
        </Suspense>
      )}

      {emergencyOpen && (
        <EmergencyCaseModal
          open={emergencyOpen}
          onClose={() => setEmergencyOpen(false)}
          db={db}
          onRequestCreated={loadSnapshot}
          onNavigate={(targetSection, filter) => {
            setEmergencyOpen(false);
            handleNavigate(targetSection, filter);
          }}
        />
      )}
    </>
  );
}
