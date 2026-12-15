import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Droplets,
  Phone,
  ShieldAlert,
  Warehouse,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { isSeedModeEnabled } from '../config/seed';
import { useAuth } from '../context/AuthContext';
import { bloodBankService } from '../services/bloodBankService';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type BloodRequest,
  type EntityDatabase,
  type SectionId,
} from '../types/schema';
import { createEmptyDatabase } from '../utils/emptyDatabase';
import { BloodGroupBadge } from './ui/Badge';
import { Modal } from './ui/Modal';

interface EmergencyCaseModalProps {
  open: boolean;
  onClose: () => void;
  db?: EntityDatabase;
  onRequestCreated?: () => Promise<void> | void;
  onNavigate?: (section: SectionId, filter?: Record<string, string>) => void;
}

export function EmergencyCaseModal({
  open,
  onClose,
  db: externalDb,
  onRequestCreated,
  onNavigate,
}: EmergencyCaseModalProps) {
  const { isAuthenticated } = useAuth();
  const seedEnabled = isSeedModeEnabled();

  const [fetchedDb, setFetchedDb] = useState<EntityDatabase | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>('O-');
  const [recipientId, setRecipientId] = useState<string>('');
  const [hospitalId, setHospitalId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdRequest, setCreatedRequest] = useState<BloodRequest | null>(null);

  const activeDb = externalDb ?? fetchedDb ?? createEmptyDatabase();
  const canLookup = Boolean(externalDb) || isAuthenticated || seedEnabled;
  const loadingDb = open && !externalDb && canLookup && fetchedDb === null && loadError === null;

  useEffect(() => {
    if (!open || externalDb || (!isAuthenticated && !seedEnabled)) return;

    let active = true;
    bloodBankService
      .getSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setFetchedDb(snapshot);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load emergency inventory.');
      });
    return () => {
      active = false;
    };
  }, [open, externalDb, isAuthenticated, seedEnabled]);

  const effectiveRecipientId =
    recipientId && activeDb.recipients.some((r) => String(r.recipient_id) === recipientId)
      ? recipientId
      : activeDb.recipients[0]
        ? String(activeDb.recipients[0].recipient_id)
        : '';

  const effectiveHospitalId =
    hospitalId && activeDb.hospitals.some((h) => String(h.hospital_id) === hospitalId)
      ? hospitalId
      : activeDb.hospitals[0]
        ? String(activeDb.hospitals[0].hospital_id)
        : '';

  const matchingStock = useMemo(() => {
    return activeDb.bloodStock
      .filter((s) => s.blood_group === selectedGroup && s.units_available > 0)
      .map((stock) => {
        const bank = activeDb.bloodBanks.find((b) => b.bank_id === stock.bank_id);
        return { stock, bank };
      })
      .sort((a, b) => b.stock.units_available - a.stock.units_available);
  }, [activeDb.bloodBanks, activeDb.bloodStock, selectedGroup]);

  const totalMatchingUnits = useMemo(
    () => matchingStock.reduce((sum, item) => sum + item.stock.units_available, 0),
    [matchingStock],
  );

  const matchingDonors = useMemo(
    () => activeDb.donors.filter((d) => d.blood_group === selectedGroup),
    [activeDb.donors, selectedGroup],
  );

  const handleDispatchRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveRecipientId || !effectiveHospitalId) {
      setSubmitError('A recipient and hospital record are required to create a blood request.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const created = await bloodBankService.saveRequest(
        {
          recipient_id: Number(effectiveRecipientId),
          hospital_id: Number(effectiveHospitalId),
          blood_group: selectedGroup,
          request_date: today,
          priority: 'High',
          request_status: 'Pending',
        },
        false,
      );
      setCreatedRequest(created);
      if (onRequestCreated) {
        await onRequestCreated();
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to dispatch emergency blood request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Emergency Case Dispatch"
      subtitle="Check live stock availability by blood group and raise a High-priority blood request"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Blood Group Selector */}
        <div>
          <p className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Select Required Blood Group</p>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {BLOOD_GROUPS.map((group) => {
              const active = selectedGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => {
                    setSelectedGroup(group);
                    setCreatedRequest(null);
                  }}
                  aria-pressed={active}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'border-red-700 bg-red-800 text-white shadow-xs dark:border-red-500 dark:bg-red-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-red-200 hover:bg-red-50/60 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:border-red-800 dark:hover:bg-red-950/50'
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stock & Donor Availability */}
        {!canLookup ? (
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 text-xs text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
              <div className="space-y-2">
                <p className="font-semibold">Authentication required for live API lookup</p>
                <p>
                  Sign in to check live hospital stock batches and dispatch a High-priority emergency
                  blood request.
                </p>
                <Link
                  to="/login"
                  state={{ from: '/app/requests' }}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-3 py-1.5 font-semibold text-white hover:bg-red-900"
                >
                  Sign In to Dispatch
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        ) : loadingDb ? (
          <div className="space-y-2" aria-busy="true">
            <div className="h-16 animate-pulse rounded-xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-800" />
            <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-800" />
          </div>
        ) : loadError ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300">
            {loadError}
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-800/50">
                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-neutral-400">Available Stock ({selectedGroup})</p>
                  <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums dark:text-neutral-100">
                    {totalMatchingUnits} units
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {matchingStock.length} batch{matchingStock.length === 1 ? '' : 'es'} ready
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400">
                  <Droplets className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-800/50">
                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-neutral-400">Registered Donors ({selectedGroup})</p>
                  <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums dark:text-neutral-100">
                    {matchingDonors.length} donors
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {matchingDonors[0] ? `Contact: ${matchingDonors[0].phone}` : 'No direct donor match'}
                  </p>
                </div>
                <BloodGroupBadge group={selectedGroup} />
              </div>
            </div>

            {/* Matching Blood Banks */}
            <div className="rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-neutral-800">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-neutral-100">
                  <Warehouse className="h-3.5 w-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
                  Matching Blood Bank Stock ({selectedGroup})
                </h3>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('blood-stock', { bloodGroup: selectedGroup })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                  >
                    Filter Inventory
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              {matchingStock.length === 0 ? (
                <p className="px-4 py-4 text-xs text-slate-500 dark:text-neutral-400">
                  No stock batches currently available for {selectedGroup}. Raise a High-priority
                  request below to alert connected hospitals and donors.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-neutral-800">
                  {matchingStock.slice(0, 4).map(({ stock, bank }) => (
                    <li
                      key={stock.stock_id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-neutral-100">
                          {bank?.bank_name ?? `Blood Bank #${stock.bank_id}`}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          {stock.component_type} • Batch #{stock.stock_id} • Exp {stock.expiry_date}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {bank?.phone && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 tabular-nums dark:text-neutral-400">
                            <Phone className="h-3 w-3 text-slate-400 dark:text-neutral-500" aria-hidden="true" />
                            {bank.phone}
                          </span>
                        )}
                        <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-bold text-red-800 tabular-nums dark:bg-red-950/60 dark:text-red-300">
                          {stock.units_available} u
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Dispatch High-Priority Request */}
            {createdRequest ? (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <div className="flex-1 space-y-2">
                    <p className="font-semibold">
                      Emergency Blood Request #{createdRequest.request_id} dispatched ({createdRequest.blood_group} • Priority: {createdRequest.priority})
                    </p>
                    <p className="text-emerald-800 dark:text-emerald-300">
                      Recorded in Blood Requests with status Pending for {createdRequest.request_date}.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {onNavigate ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('requests', { priority: 'High' })}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 font-semibold text-white hover:bg-emerald-900"
                        >
                          Open High-Priority Requests
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <Link
                          to="/app/requests"
                          onClick={onClose}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 font-semibold text-white hover:bg-emerald-900"
                        >
                          Open Requests Console
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : isAuthenticated ? (
              <form
                onSubmit={handleDispatchRequest}
                className="space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-4 dark:border-red-900/70 dark:bg-red-950/35"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-neutral-100">
                  <AlertTriangle className="h-4 w-4 text-red-700 dark:text-red-400" aria-hidden="true" />
                  Raise High-Priority Emergency Request ({selectedGroup})
                </div>

                {submitError && (
                  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300">
                    {submitError}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="emergency-recipient" className="block text-[11px] font-semibold text-slate-700 dark:text-neutral-300">
                      Recipient
                    </label>
                    <select
                      id="emergency-recipient"
                      value={effectiveRecipientId}
                      onChange={(e) => setRecipientId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-red-700 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    >
                      {activeDb.recipients.map((r) => (
                        <option key={r.recipient_id} value={r.recipient_id}>
                          #{r.recipient_id} • {r.name} ({r.blood_group})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="emergency-hospital" className="block text-[11px] font-semibold text-slate-700 dark:text-neutral-300">
                      Requesting Hospital
                    </label>
                    <select
                      id="emergency-hospital"
                      value={effectiveHospitalId}
                      onChange={(e) => setHospitalId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-red-700 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    >
                      {activeDb.hospitals.map((h) => (
                        <option key={h.hospital_id} value={h.hospital_id}>
                          #{h.hospital_id} • {h.address} ({h.city})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-neutral-400">
                    <Building2 className="h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" aria-hidden="true" />
                    Creates a High-priority Pending blood request immediately
                  </span>
                  <button
                    type="submit"
                    disabled={submitting || !effectiveRecipientId || !effectiveHospitalId}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-100 px-4 py-2 text-xs font-bold text-red-900 shadow-xs transition-colors hover:border-red-300 hover:bg-red-200/80 disabled:opacity-50 dark:border-red-800/80 dark:bg-red-950/75 dark:text-red-200 dark:hover:bg-red-900/80"
                  >
                    {submitting ? 'Dispatching...' : `Dispatch ${selectedGroup} Emergency`}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-neutral-800 dark:bg-neutral-800/50">
                <span className="text-slate-600 dark:text-neutral-300">
                  Sign in as an operator to dispatch a High-priority blood request.
                </span>
                <Link
                  to="/login"
                  state={{ from: '/app/requests' }}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-3 py-1.5 font-semibold text-white hover:bg-red-900"
                >
                  Sign In to Dispatch
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
