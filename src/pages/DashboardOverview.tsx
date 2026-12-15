import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarClock,
  ClipboardList,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Warehouse,
} from 'lucide-react';
import { BloodGroupBadge, StatusBadge } from '../components/ui/Badge';
import { EcgPulseLine } from '../components/ui/EcgPulseLine';
import { AnimatedNumber, StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { BLOOD_GROUPS, type EntityDatabase, type SectionId } from '../types/schema';

interface DashboardOverviewProps {
  db: EntityDatabase;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (section: SectionId, prefillFilter?: Record<string, string>) => void;
}

export function DashboardOverview({
  db,
  loading,
  error,
  onRetry,
  onNavigate,
}: DashboardOverviewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [activeSpotlightIdx, setActiveSpotlightIdx] = useState(0);
  const [gridHovered, setGridHovered] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || gridHovered) return undefined;
    const timer = window.setInterval(() => {
      setActiveSpotlightIdx((prev) => (prev + 1) % 6);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, gridHovered]);
  const effectiveBankId =
    selectedBankId && db.bloodBanks.some((b) => String(b.bank_id) === selectedBankId)
      ? selectedBankId
      : db.bloodBanks[0]
        ? String(db.bloodBanks[0].bank_id)
        : '';

  const totalUnits = useMemo(
    () => db.bloodStock.reduce((sum, item) => sum + item.units_available, 0),
    [db.bloodStock],
  );

  const pendingRequests = useMemo(
    () => db.requests.filter((r) => r.request_status === 'Pending'),
    [db.requests],
  );

  const highPriorityPending = useMemo(
    () => pendingRequests.filter((r) => r.priority === 'High').length,
    [pendingRequests],
  );

  const scheduledAppointments = useMemo(
    () => db.appointments.filter((a) => a.appointment_status === 'Scheduled').length,
    [db.appointments],
  );

  const positiveTestsCount = useMemo(
    () =>
      db.bloodTests.filter(
        (t) =>
          t.HIV_result.toLowerCase() === 'positive' ||
          t.Hepatitis_result.toLowerCase() === 'positive' ||
          t.malaria_result.toLowerCase() === 'positive',
      ).length,
    [db.bloodTests],
  );

  const stockByGroup = useMemo(() => {
    const map = new Map<string, { units: number; batches: number; components: string[] }>();
    for (const bg of BLOOD_GROUPS) {
      map.set(bg, { units: 0, batches: 0, components: [] });
    }
    for (const item of db.bloodStock) {
      const entry = map.get(item.blood_group) ?? { units: 0, batches: 0, components: [] };
      entry.units += item.units_available;
      entry.batches += 1;
      if (item.component_type && !entry.components.includes(item.component_type)) {
        entry.components.push(item.component_type);
      }
      map.set(item.blood_group, entry);
    }
    return map;
  }, [db.bloodStock]);

  const maxGroupUnits = useMemo(() => {
    let max = 1;
    stockByGroup.forEach((v) => {
      if (v.units > max) max = v.units;
    });
    return max;
  }, [stockByGroup]);

  const selectedBankStock = useMemo(
    () => db.bloodStock.filter((s) => String(s.bank_id) === effectiveBankId),
    [db.bloodStock, effectiveBankId],
  );

  const recentActivity = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      title: string;
      subtitle: string;
      status: string;
      section: SectionId;
    }> = [];

    for (const d of db.donations.slice(-4)) {
      const donor = db.donors.find((x) => x.donor_id === d.donor_id);
      const bank = db.bloodBanks.find((b) => b.bank_id === d.bank_id);
      items.push({
        id: `don-${d.donation_id}`,
        date: d.donation_date,
        title: `Donation #${d.donation_id} • ${donor?.name ?? `Donor #${d.donor_id}`}`,
        subtitle: `${d.blood_group} • ${d.quantity} ml at ${bank?.bank_name ?? `Bank #${d.bank_id}`}`,
        status: d.donation_status,
        section: 'donations',
      });
    }

    for (const t of db.transactions.slice(0, 4)) {
      items.push({
        id: `tx-${t.transaction_id}`,
        date: t.transaction_date,
        title: `Transaction #${t.transaction_id} • ${t.transaction_type}`,
        subtitle: `${t.units_issued} units • Request #${t.request_id} / Stock #${t.stock_id}`,
        status: t.status,
        section: 'transactions',
      });
    }

    for (const a of db.appointments.slice(0, 4)) {
      const donor = db.donors.find((x) => x.donor_id === a.donor_id);
      items.push({
        id: `apt-${a.appointment_id}`,
        date: a.appointment_date,
        title: `Appointment #${a.appointment_id} • ${a.purpose}`,
        subtitle: `${donor?.name ?? `Donor #${a.donor_id}`} at ${a.appointment_time}`,
        status: a.appointment_status,
        section: 'appointments',
      });
    }

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  }, [db]);

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/70 px-6 py-12 text-center dark:border-red-900/70 dark:bg-red-950/40"
      >
        <AlertCircle className="h-8 w-8 text-red-700 dark:text-red-400" />
        <h2 className="mt-3 text-base font-semibold text-red-900 dark:text-red-200">Dashboard data failed to load</h2>
        <p className="mt-1 max-w-md text-xs text-red-800 dark:text-red-300">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-xs font-medium text-white hover:bg-red-800"
        >
          Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900" />
        ))}
      </div>
    );
  }

  const kpis = [
    {
      label: 'Registered Donors',
      value: db.donors.length,
      detail: `${new Set(db.donors.map((d) => d.city)).size} cities represented`,
      icon: HeartHandshake,
      section: 'donors' as SectionId,
    },
    {
      label: 'Inventory Units',
      value: totalUnits,
      detail: `Across ${db.bloodStock.length} stock batches`,
      icon: Droplets,
      section: 'blood-stock' as SectionId,
    },
    {
      label: 'Pending Requests',
      value: pendingRequests.length,
      detail: `${highPriorityPending} marked High priority`,
      icon: ClipboardList,
      section: 'requests' as SectionId,
    },
    {
      label: 'Scheduled Appointments',
      value: scheduledAppointments,
      detail: `${db.appointments.length} total appointments`,
      icon: CalendarClock,
      section: 'appointments' as SectionId,
    },
    {
      label: 'Partner Hospitals & Banks',
      value: db.hospitals.length + db.bloodBanks.length,
      detail: `${db.hospitals.length} hospitals • ${db.bloodBanks.length} blood banks`,
      icon: Building2,
      section: 'hospitals' as SectionId,
    },
    {
      label: 'Positive Test Flags',
      value: positiveTestsCount,
      detail: `Out of ${db.bloodTests.length} screening records`,
      icon: FlaskConical,
      section: 'blood-tests' as SectionId,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div
        onMouseEnter={() => setGridHovered(true)}
        onMouseLeave={() => setGridHovered(false)}
      >
        <StaggerGrid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {kpis.map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <StaggerItem key={kpi.label}>
                <SpotlightCard
                  onClick={() => onNavigate(kpi.section)}
                  autoActive={!gridHovered && !prefersReducedMotion && idx === activeSpotlightIdx}
                >
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">{kpi.label}</p>
                    <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-neutral-100">
                      <AnimatedNumber value={kpi.value} />
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">{kpi.detail}</p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-700 transition-transform duration-150 group-hover:scale-105 group-hover:bg-red-100/80 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400 dark:group-hover:bg-red-950">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>

      {/* Transparent ECG Telemetry Divider between KPIs and Stock Matrix */}
      <motion.section
        aria-label="Blood bank operational telemetry"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="bg-transparent py-1"
      >
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">
              Operational Telemetry
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums dark:text-neutral-400">
              • {totalUnits} units across {db.bloodBanks.length} banks • {pendingRequests.length} pending requests
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-neutral-400">
            {db.donors.length} donors • {db.bloodTests.length} screenings
          </span>
        </div>
        <EcgPulseLine />
      </motion.section>

      {/* Stock Matrix + Bank Stock */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="stock-matrix-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="stock-matrix-heading" className="text-sm font-semibold text-slate-900 dark:text-neutral-100">
                Stock Levels by Blood Group
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Recorded units across all banks (select a group to filter inventory)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('blood-stock')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
            >
              View full inventory
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {BLOOD_GROUPS.map((group, idx) => {
              const data = stockByGroup.get(group) ?? { units: 0, batches: 0, components: [] };
              const pct = Math.round((data.units / maxGroupUnits) * 100);
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => onNavigate('blood-stock', { bloodGroup: group })}
                  className="rounded-lg border border-slate-200/90 bg-slate-50/60 p-3 text-left transition-colors hover:border-red-200 hover:bg-red-50/30 dark:border-neutral-800 dark:bg-neutral-800/50 dark:hover:border-red-800/80 dark:hover:bg-red-950/30"
                >
                  <div className="flex items-center justify-between">
                    <BloodGroupBadge group={group} />
                    <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-neutral-100">
                      {data.units} units
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-neutral-700">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-red-700 dark:bg-red-600"
                    />
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-slate-500 dark:text-neutral-400">
                    {data.batches} batch(es)
                    {data.components.length > 0 ? ` • ${data.components.join(', ')}` : ''}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bank Stock Lookup (GetAvailableStockByBank) */}
        <section
          aria-labelledby="bank-stock-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="flex items-center gap-2">
            <Warehouse className="h-4 w-4 text-red-700 dark:text-red-400" aria-hidden="true" />
            <h2 id="bank-stock-heading" className="text-sm font-semibold text-slate-900 dark:text-neutral-100">
              Stock by Blood Bank
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-neutral-400">
            Mirrors <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-neutral-800 dark:text-neutral-300">GetAvailableStockByBank</code>
          </p>

          <label htmlFor="dashboard-bank-select" className="sr-only">
            Select blood bank
          </label>
          <select
            id="dashboard-bank-select"
            value={effectiveBankId}
            onChange={(e) => setSelectedBankId(e.target.value)}
            disabled={db.bloodBanks.length === 0}
            className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 disabled:bg-slate-100 disabled:text-slate-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:disabled:bg-neutral-900 dark:disabled:text-neutral-600"
          >
            {db.bloodBanks.length === 0 ? (
              <option value="">No blood banks available</option>
            ) : (
              db.bloodBanks.map((bank) => (
                <option key={bank.bank_id} value={bank.bank_id}>
                  #{bank.bank_id} — {bank.bank_name} ({bank.city})
                </option>
              ))
            )}
          </select>

          <div className="mt-4 space-y-2.5">
            {selectedBankStock.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-neutral-700 dark:text-neutral-400">
                No stock batches recorded for this blood bank.
              </p>
            ) : (
              selectedBankStock.map((s) => (
                <div
                  key={s.stock_id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-800/50"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <BloodGroupBadge group={s.blood_group} />
                      <span className="text-xs font-medium text-slate-800 dark:text-neutral-200">{s.component_type}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400">
                      Collected {s.collection_date} • Exp {s.expiry_date}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-neutral-100">
                    {s.units_available}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Pending Requests + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="pending-requests-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 id="pending-requests-heading" className="text-sm font-semibold text-slate-900 dark:text-neutral-100">
                Pending Blood Requests
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Sorted with High priority first</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('requests', { status: 'Pending' })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
            >
              Manage requests
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-neutral-800">
            {pendingRequests.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-neutral-700 dark:text-neutral-400">
                No pending blood requests found.
              </p>
            ) : (
              [...pendingRequests]
                .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === 'High' ? -1 : 1))
                .map((req) => {
                  const recipient = db.recipients.find((r) => r.recipient_id === req.recipient_id);
                  const hospital = db.hospitals.find((h) => h.hospital_id === req.hospital_id);
                  return (
                    <div key={req.request_id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-neutral-100">
                            #{req.request_id} • {recipient?.name ?? `Recipient #${req.recipient_id}`}
                          </span>
                          <BloodGroupBadge group={req.blood_group} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-neutral-400">
                          Hospital #{req.hospital_id} ({hospital?.city ?? 'Unknown'}) • Date {req.request_date}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge value={req.priority} />
                        <StatusBadge value={req.request_status} />
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </section>

        <section
          aria-labelledby="recent-activity-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-red-700 dark:text-red-400" aria-hidden="true" />
              <h2 id="recent-activity-heading" className="text-sm font-semibold text-slate-900 dark:text-neutral-100">
                Recent Recorded Activity
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 dark:text-neutral-500">By stored record date</span>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-neutral-800">
            {recentActivity.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-neutral-700 dark:text-neutral-400">
                No recent donations, transactions, or appointments recorded yet.
              </p>
            ) : (
              recentActivity.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-neutral-800/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-neutral-100">{item.title}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-neutral-400">
                      {item.date} • {item.subtitle}
                    </p>
                  </div>
                  <StatusBadge value={item.status} />
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
