import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, X } from 'lucide-react';
import { EntityDetailDrawer, type EntitySectionId } from '../components/EntityDetailDrawer';
import { EntityFormModal } from '../components/EntityFormModal';
import { BloodGroupBadge, StatusBadge } from '../components/ui/Badge';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/Modal';
import { bloodBankService } from '../services/bloodBankService';
import {
  APPOINTMENT_STATUSES,
  BLOOD_GROUPS,
  COMPONENT_TYPES,
  DONATION_STATUSES,
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  STAFF_GENDERS,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  type Appointment,
  type BloodBank,
  type BloodDonation,
  type BloodRequest,
  type BloodStock,
  type BloodTest,
  type BloodTransaction,
  type Doctor,
  type Donor,
  type EntityDatabase,
  type Hospital,
  type Recipient,
  type SectionId,
  type Staff,
} from '../types/schema';

interface EntitySectionPageProps {
  section: EntitySectionId;
  db: EntityDatabase;
  loading: boolean;
  error: string | null;
  initialFilters?: Record<string, string>;
  onRefresh: () => Promise<void>;
  onNavigate: (section: SectionId, filter?: Record<string, string>) => void;
}

interface FilterOption {
  key: string;
  label: string;
  options: Array<{ value: string; label: string }>;
}

export function EntitySectionPage({
  section,
  db,
  loading,
  error,
  initialFilters,
  onRefresh,
  onNavigate,
}: EntitySectionPageProps) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>(initialFilters ?? {});
  const [selectedRecord, setSelectedRecord] = useState<Record<string, unknown> | null>(null);
  const [editingRecord, setEditingRecord] = useState<Record<string, unknown> | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState<Record<string, unknown> | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const meta = useMemo(() => getSectionMeta(section, db), [section, db]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meta.rows.filter((row) => {
      if (!meta.matchesFilters(row, filters)) return false;
      if (!q) return true;
      return meta.searchableText(row).toLowerCase().includes(q);
    });
  }, [meta, filters, search]);

  const handleSave = async (payload: Record<string, unknown>, isEdit: boolean) => {
    switch (section) {
      case 'donors':
        await bloodBankService.saveDonor(payload as unknown as Donor, isEdit);
        break;
      case 'hospitals':
        await bloodBankService.saveHospital(payload as unknown as Hospital, isEdit);
        break;
      case 'recipients':
        await bloodBankService.saveRecipient(payload as unknown as Recipient, isEdit);
        break;
      case 'blood-banks':
        await bloodBankService.saveBloodBank(payload as unknown as BloodBank, isEdit);
        break;
      case 'blood-stock':
        await bloodBankService.saveBloodStock(payload as unknown as BloodStock, isEdit);
        break;
      case 'donations':
        await bloodBankService.saveDonation(payload as unknown as BloodDonation, isEdit);
        break;
      case 'requests':
        await bloodBankService.saveRequest(payload as unknown as BloodRequest, isEdit);
        break;
      case 'transactions':
        await bloodBankService.saveTransaction(payload as unknown as BloodTransaction, isEdit);
        break;
      case 'doctors':
        await bloodBankService.saveDoctor(payload as unknown as Doctor, isEdit);
        break;
      case 'staff':
        await bloodBankService.saveStaff(payload as unknown as Staff, isEdit);
        break;
      case 'blood-tests':
        await bloodBankService.saveBloodTest(payload as unknown as BloodTest, isEdit);
        break;
      case 'appointments':
        await bloodBankService.saveAppointment(payload as unknown as Appointment, isEdit);
        break;
    }
    await onRefresh();
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    const id = Number(meta.getRowId(deletingRecord));
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      switch (section) {
        case 'donors':
          await bloodBankService.deleteDonor(id);
          break;
        case 'hospitals':
          await bloodBankService.deleteHospital(id);
          break;
        case 'recipients':
          await bloodBankService.deleteRecipient(id);
          break;
        case 'blood-banks':
          await bloodBankService.deleteBloodBank(id);
          break;
        case 'blood-stock':
          await bloodBankService.deleteBloodStock(id);
          break;
        case 'donations':
          await bloodBankService.deleteDonation(id);
          break;
        case 'requests':
          await bloodBankService.deleteRequest(id);
          break;
        case 'transactions':
          await bloodBankService.deleteTransaction(id);
          break;
        case 'doctors':
          await bloodBankService.deleteDoctor(id);
          break;
        case 'staff':
          await bloodBankService.deleteStaff(id);
          break;
        case 'blood-tests':
          await bloodBankService.deleteBloodTest(id);
          break;
        case 'appointments':
          await bloodBankService.deleteAppointment(id);
          break;
      }
      setDeletingRecord(null);
      setSelectedRecord(null);
      await onRefresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete record.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasActiveFilters = Boolean(search.trim()) || Object.values(filters).some(Boolean);

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-neutral-100">{meta.title}</h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              {meta.subtitle} • Showing {filteredRows.length} of {meta.rows.length} records
            </p>
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setEditingRecord(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-900"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {meta.createLabel}
          </motion.button>
        </div>

        {/* Search & Relationship Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-neutral-500"
              aria-hidden="true"
            />
            <label htmlFor={`search-${section}`} className="sr-only">
              Search {meta.title}
            </label>
            <input
              id={`search-${section}`}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={meta.searchPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500"
            />
          </div>

          {meta.filterDefs.map((f) => (
            <div key={f.key} className="min-w-[140px]">
              <label htmlFor={`filter-${section}-${f.key}`} className="sr-only">
                Filter by {f.label}
              </label>
              <select
                id={`filter-${section}-${f.key}`}
                value={filters[f.key] ?? ''}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    [f.key]: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
              >
                <option value="">All {f.label}</option>
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilters({});
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      <DataTable
        rows={filteredRows}
        columns={meta.columns}
        getRowId={meta.getRowId}
        loading={loading}
        error={error}
        onRetry={onRefresh}
        emptyTitle={meta.rows.length === 0 ? `No ${meta.title.toLowerCase()} yet` : undefined}
        emptyDescription={
          meta.rows.length === 0
            ? `No records are currently stored. Click "${meta.createLabel}" to add the first record.`
            : undefined
        }
        onClearFilters={
          hasActiveFilters
            ? () => {
                setSearch('');
                setFilters({});
              }
            : undefined
        }
        onView={(row) => setSelectedRecord(row)}
        onEdit={(row) => {
          setEditingRecord(row);
          setFormOpen(true);
        }}
        onDelete={(row) => {
          setDeleteError(null);
          setDeletingRecord(row);
        }}
      />

      <EntityDetailDrawer
        open={Boolean(selectedRecord)}
        section={section}
        record={selectedRecord}
        db={db}
        onClose={() => setSelectedRecord(null)}
        onEdit={() => {
          if (selectedRecord) {
            setEditingRecord(selectedRecord);
            setFormOpen(true);
          }
        }}
        onNavigate={onNavigate}
      />

      <EntityFormModal
        key={`${section}-${formOpen ? 'open' : 'closed'}-${editingRecord ? meta.getRowId(editingRecord) : 'new'}`}
        open={formOpen}
        section={section}
        initialRecord={editingRecord}
        db={db}
        onClose={() => {
          setFormOpen(false);
          setEditingRecord(null);
        }}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deletingRecord)}
        onClose={() => {
          setDeletingRecord(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDelete}
        title={`Delete ${meta.singularLabel}?`}
        description={`You are about to permanently remove ${meta.singularLabel} #${
          deletingRecord ? meta.getRowId(deletingRecord) : ''
        }. Foreign-key references in MySQL will block deletion if linked records exist.`}
        loading={deleteLoading}
        errorMessage={deleteError}
      />
    </div>
  );
}

interface SectionMeta {
  title: string;
  singularLabel: string;
  subtitle: string;
  createLabel: string;
  searchPlaceholder: string;
  rows: Record<string, unknown>[];
  columns: ColumnDef<Record<string, unknown>>[];
  getRowId: (row: Record<string, unknown>) => string | number;
  filterDefs: FilterOption[];
  matchesFilters: (row: Record<string, unknown>, filters: Record<string, string>) => boolean;
  searchableText: (row: Record<string, unknown>) => string;
}

function getSectionMeta(section: EntitySectionId, db: EntityDatabase): SectionMeta {
  const donorName = (id: number) => db.donors.find((d) => d.donor_id === id)?.name ?? `Donor #${id}`;
  const bankName = (id: number) => db.bloodBanks.find((b) => b.bank_id === id)?.bank_name ?? `Bank #${id}`;
  const hospitalLabel = (id: number) => {
    const h = db.hospitals.find((x) => x.hospital_id === id);
    return h ? `#${h.hospital_id} (${h.address}, ${h.city})` : `Hospital #${id}`;
  };
  const recipientName = (id: number) =>
    db.recipients.find((r) => r.recipient_id === id)?.name ?? `Recipient #${id}`;

  switch (section) {
    case 'donors':
      return {
        title: 'Donors Directory',
        singularLabel: 'Donor',
        subtitle: 'SQL table: donor (filterable by blood group per GetDonorsByBloodGroup)',
        createLabel: 'Add Donor',
        searchPlaceholder: 'Search donor name, phone, email, city...',
        rows: db.donors as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.donor_id),
        filterDefs: [
          {
            key: 'bloodGroup',
            label: 'Blood Groups',
            options: BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg })),
          },
          {
            key: 'city',
            label: 'Cities',
            options: [...new Set(db.donors.map((d) => d.city))].sort().map((c) => ({ value: c, label: c })),
          },
        ],
        matchesFilters: (r, f) =>
          (!f.bloodGroup || r.blood_group === f.bloodGroup) && (!f.city || r.city === f.city),
        searchableText: (r) => `${r.donor_id} ${r.name} ${r.blood_group} ${r.phone} ${r.city} ${r.email}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.donor_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.donor_id)}</span> },
          { key: 'name', header: 'Name', sortable: true, sortValue: (r) => String(r.name), render: (r) => <span className="font-semibold text-slate-900">{String(r.name)}</span> },
          { key: 'age', header: 'Age', sortable: true, sortValue: (r) => Number(r.age), render: (r) => <span className="tabular-nums">{String(r.age)}</span> },
          { key: 'blood_group', header: 'Blood Group', sortable: true, sortValue: (r) => String(r.blood_group), render: (r) => <BloodGroupBadge group={String(r.blood_group)} /> },
          { key: 'city', header: 'City', sortable: true, sortValue: (r) => String(r.city), render: (r) => String(r.city) },
          { key: 'contact', header: 'Contact', render: (r) => <div className="text-xs"><div className="tabular-nums">{String(r.phone)}</div><div className="text-slate-500">{String(r.email)}</div></div> },
        ],
      };

    case 'recipients':
      return {
        title: 'Recipients Registry',
        singularLabel: 'Recipient',
        subtitle: 'SQL table: recipient (linked to hospital via hospital_id)',
        createLabel: 'Add Recipient',
        searchPlaceholder: 'Search recipient name, city, phone...',
        rows: db.recipients as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.recipient_id),
        filterDefs: [
          {
            key: 'hospitalId',
            label: 'Hospitals',
            options: db.hospitals.map((h) => ({ value: String(h.hospital_id), label: hospitalLabel(h.hospital_id) })),
          },
          {
            key: 'bloodGroup',
            label: 'Blood Groups',
            options: BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg })),
          },
        ],
        matchesFilters: (r, f) =>
          (!f.hospitalId || String(r.hospital_id) === f.hospitalId) &&
          (!f.bloodGroup || r.blood_group === f.bloodGroup),
        searchableText: (r) => `${r.recipient_id} ${r.name} ${r.blood_group} ${r.phone} ${r.city} ${hospitalLabel(Number(r.hospital_id))}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.recipient_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.recipient_id)}</span> },
          { key: 'name', header: 'Recipient', sortable: true, sortValue: (r) => String(r.name), render: (r) => <div><div className="font-semibold text-slate-900">{String(r.name)}</div><div className="text-xs text-slate-500">{String(r.gender)}, {String(r.age)} yrs</div></div> },
          { key: 'blood_group', header: 'Blood Group', sortable: true, sortValue: (r) => String(r.blood_group), render: (r) => <BloodGroupBadge group={String(r.blood_group)} /> },
          { key: 'hospital', header: 'Hospital', render: (r) => <span className="text-xs text-slate-700">{hospitalLabel(Number(r.hospital_id))}</span> },
          { key: 'city', header: 'City', render: (r) => String(r.city) },
          { key: 'phone', header: 'Phone', render: (r) => <span className="text-xs tabular-nums">{String(r.phone)}</span> },
        ],
      };

    case 'hospitals':
      return {
        title: 'Partner Hospitals',
        singularLabel: 'Hospital',
        subtitle: 'SQL table: hospital (note: schema omits hospital_name; maps Address & contact_persson)',
        createLabel: 'Add Hospital',
        searchPlaceholder: 'Search address, city, phone, register #...',
        rows: db.hospitals as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.hospital_id),
        filterDefs: [
          {
            key: 'city',
            label: 'Cities',
            options: [...new Set(db.hospitals.map((h) => h.city))].sort().map((c) => ({ value: c, label: c })),
          },
        ],
        matchesFilters: (r, f) => !f.city || r.city === f.city,
        searchableText: (r) => `${r.hospital_id} ${r.address} ${r.city} ${r.phone} ${r.register_number} ${r.contact_person}`,
        columns: [
          { key: 'id', header: 'Hospital ID', sortable: true, sortValue: (r) => Number(r.hospital_id), render: (r) => <span className="font-mono text-xs font-semibold text-slate-700">#{String(r.hospital_id)}</span> },
          { key: 'address', header: 'Address', sortable: true, sortValue: (r) => String(r.address), render: (r) => <span className="font-semibold text-slate-900">{String(r.address)}</span> },
          { key: 'city', header: 'City', sortable: true, sortValue: (r) => String(r.city), render: (r) => String(r.city) },
          { key: 'register_number', header: 'Reg #', sortable: true, sortValue: (r) => Number(r.register_number), render: (r) => <span className="tabular-nums">#{String(r.register_number)}</span> },
          { key: 'phone', header: 'Phone', render: (r) => <span className="text-xs tabular-nums">{String(r.phone)}</span> },
          { key: 'contact', header: 'Contact Person', render: (r) => <span className="text-xs text-slate-600">{String(r.contact_person)}</span> },
        ],
      };

    case 'blood-banks':
      return {
        title: 'Blood Banks Network',
        singularLabel: 'Blood Bank',
        subtitle: 'SQL table: blood_bank (connected to stock, donations, and appointments)',
        createLabel: 'Add Blood Bank',
        searchPlaceholder: 'Search bank name, city, address, email...',
        rows: db.bloodBanks as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.bank_id),
        filterDefs: [
          {
            key: 'city',
            label: 'Cities',
            options: [...new Set(db.bloodBanks.map((b) => b.city))].sort().map((c) => ({ value: c, label: c })),
          },
        ],
        matchesFilters: (r, f) => !f.city || r.city === f.city,
        searchableText: (r) => `${r.bank_id} ${r.bank_name} ${r.address} ${r.city} ${r.state} ${r.phone} ${r.email}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.bank_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.bank_id)}</span> },
          { key: 'bank_name', header: 'Bank Name', sortable: true, sortValue: (r) => String(r.bank_name), render: (r) => <span className="font-semibold text-slate-900">{String(r.bank_name)}</span> },
          { key: 'location', header: 'Location', render: (r) => <div className="text-xs"><div>{String(r.address)}</div><div className="text-slate-500">{String(r.city)}, {String(r.state)}</div></div> },
          { key: 'contact', header: 'Contact', render: (r) => <div className="text-xs"><div className="tabular-nums">{String(r.phone)}</div><div className="text-slate-500">{String(r.email)}</div></div> },
        ],
      };

    case 'blood-stock':
      return {
        title: 'Blood Inventory',
        singularLabel: 'Stock Batch',
        subtitle: 'SQL table: blood_stock (supports GetAvailableStockByBank)',
        createLabel: 'Add Stock Batch',
        searchPlaceholder: 'Search blood group, component, bank, dates...',
        rows: db.bloodStock as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.stock_id),
        filterDefs: [
          {
            key: 'bankId',
            label: 'Blood Banks',
            options: db.bloodBanks.map((b) => ({ value: String(b.bank_id), label: b.bank_name })),
          },
          {
            key: 'bloodGroup',
            label: 'Blood Groups',
            options: BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg })),
          },
          {
            key: 'componentType',
            label: 'Components',
            options: COMPONENT_TYPES.map((c) => ({ value: c, label: c })),
          },
        ],
        matchesFilters: (r, f) =>
          (!f.bankId || String(r.bank_id) === f.bankId) &&
          (!f.bloodGroup || r.blood_group === f.bloodGroup) &&
          (!f.componentType || r.component_type === f.componentType),
        searchableText: (r) => `${r.stock_id} ${r.blood_group} ${r.component_type} ${bankName(Number(r.bank_id))} ${r.collection_date} ${r.expiry_date}`,
        columns: [
          { key: 'id', header: 'Stock ID', sortable: true, sortValue: (r) => Number(r.stock_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.stock_id)}</span> },
          { key: 'bank', header: 'Blood Bank', render: (r) => <span className="font-medium text-slate-800">{bankName(Number(r.bank_id))}</span> },
          { key: 'blood_group', header: 'Blood Group', sortable: true, sortValue: (r) => String(r.blood_group), render: (r) => <BloodGroupBadge group={String(r.blood_group)} /> },
          { key: 'component_type', header: 'Component', sortable: true, sortValue: (r) => String(r.component_type), render: (r) => String(r.component_type) },
          { key: 'units', header: 'Units', sortable: true, sortValue: (r) => Number(r.units_available), render: (r) => <span className="font-semibold text-slate-900 tabular-nums">{String(r.units_available)}</span> },
          { key: 'dates', header: 'Collection / Expiry', render: (r) => <div className="text-xs tabular-nums"><div>Col: {String(r.collection_date)}</div><div className="text-slate-500">Exp: {String(r.expiry_date)}</div></div> },
        ],
      };

    case 'donations':
      return {
        title: 'Blood Donations',
        singularLabel: 'Donation',
        subtitle: 'SQL table: blood_donation (supports GetDonationsByDonor)',
        createLabel: 'Record Donation',
        searchPlaceholder: 'Search donor, bank, date, blood group...',
        rows: db.donations as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.donation_id),
        filterDefs: [
          {
            key: 'donorId',
            label: 'Donors',
            options: db.donors.map((d) => ({ value: String(d.donor_id), label: `#${d.donor_id} — ${d.name}` })),
          },
          {
            key: 'bankId',
            label: 'Blood Banks',
            options: db.bloodBanks.map((b) => ({ value: String(b.bank_id), label: b.bank_name })),
          },
          {
            key: 'status',
            label: 'Statuses',
            options: DONATION_STATUSES.map((s) => ({ value: s, label: s })),
          },
        ],
        matchesFilters: (r, f) =>
          (!f.donorId || String(r.donor_id) === f.donorId) &&
          (!f.bankId || String(r.bank_id) === f.bankId) &&
          (!f.status || r.donation_status === f.status),
        searchableText: (r) => `${r.donation_id} ${donorName(Number(r.donor_id))} ${bankName(Number(r.bank_id))} ${r.blood_group} ${r.donation_date} ${r.donation_status}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.donation_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.donation_id)}</span> },
          { key: 'donor', header: 'Donor', render: (r) => <span className="font-semibold text-slate-900">{donorName(Number(r.donor_id))}</span> },
          { key: 'bank', header: 'Blood Bank', render: (r) => <span className="text-xs text-slate-700">{bankName(Number(r.bank_id))}</span> },
          { key: 'blood_group', header: 'Group', render: (r) => <BloodGroupBadge group={String(r.blood_group)} /> },
          { key: 'metrics', header: 'Qty / Hb', render: (r) => <span className="text-xs tabular-nums">{String(r.quantity)} ml • Hb {String(r.hemoglobin_level)}</span> },
          { key: 'date', header: 'Date', sortable: true, sortValue: (r) => String(r.donation_date), render: (r) => <span className="text-xs tabular-nums">{String(r.donation_date)}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge value={String(r.donation_status)} /> },
        ],
      };

    case 'requests':
      return {
        title: 'Blood Requests',
        singularLabel: 'Blood Request',
        subtitle: 'SQL table: blood_request (filter by status, priority, blood group, or hospital)',
        createLabel: 'New Request',
        searchPlaceholder: 'Search recipient, hospital, blood group, date...',
        rows: db.requests as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.request_id),
        filterDefs: [
          { key: 'status', label: 'Statuses', options: REQUEST_STATUSES.map((s) => ({ value: s, label: s })) },
          { key: 'priority', label: 'Priorities', options: REQUEST_PRIORITIES.map((p) => ({ value: p, label: p })) },
          { key: 'bloodGroup', label: 'Blood Groups', options: BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg })) },
          { key: 'hospitalId', label: 'Hospitals', options: db.hospitals.map((h) => ({ value: String(h.hospital_id), label: hospitalLabel(h.hospital_id) })) },
        ],
        matchesFilters: (r, f) =>
          (!f.status || r.request_status === f.status) &&
          (!f.priority || r.priority === f.priority) &&
          (!f.bloodGroup || r.blood_group === f.bloodGroup) &&
          (!f.hospitalId || String(r.hospital_id) === f.hospitalId),
        searchableText: (r) => `${r.request_id} ${recipientName(Number(r.recipient_id))} ${hospitalLabel(Number(r.hospital_id))} ${r.blood_group} ${r.request_date} ${r.priority} ${r.request_status}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.request_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.request_id)}</span> },
          { key: 'recipient', header: 'Recipient', render: (r) => <span className="font-semibold text-slate-900">{recipientName(Number(r.recipient_id))}</span> },
          { key: 'hospital', header: 'Hospital', render: (r) => <span className="text-xs text-slate-600">{hospitalLabel(Number(r.hospital_id))}</span> },
          { key: 'blood_group', header: 'Blood Group', render: (r) => <BloodGroupBadge group={String(r.blood_group)} /> },
          { key: 'date', header: 'Date', sortable: true, sortValue: (r) => String(r.request_date), render: (r) => <span className="text-xs tabular-nums">{String(r.request_date)}</span> },
          { key: 'priority', header: 'Priority', render: (r) => <StatusBadge value={String(r.priority)} /> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge value={String(r.request_status)} /> },
        ],
      };

    case 'transactions':
      return {
        title: 'Blood Transactions',
        singularLabel: 'Transaction',
        subtitle: 'SQL table: blood_transaction (connects blood_request & blood_stock)',
        createLabel: 'Log Transaction',
        searchPlaceholder: 'Search type, status, request #, stock #, date...',
        rows: db.transactions as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.transaction_id),
        filterDefs: [
          { key: 'type', label: 'Types', options: TRANSACTION_TYPES.map((t) => ({ value: t, label: t })) },
          { key: 'status', label: 'Statuses', options: TRANSACTION_STATUSES.map((s) => ({ value: s, label: s })) },
          { key: 'requestId', label: 'Requests', options: db.requests.map((r) => ({ value: String(r.request_id), label: `Request #${r.request_id}` })) },
          { key: 'stockId', label: 'Stock Batches', options: db.bloodStock.map((s) => ({ value: String(s.stock_id), label: `Stock #${s.stock_id} (${s.blood_group})` })) },
        ],
        matchesFilters: (r, f) =>
          (!f.type || r.transaction_type === f.type) &&
          (!f.status || r.status === f.status) &&
          (!f.requestId || String(r.request_id) === f.requestId) &&
          (!f.stockId || String(r.stock_id) === f.stockId),
        searchableText: (r) => `${r.transaction_id} ${r.request_id} ${r.stock_id} ${r.transaction_type} ${r.status} ${r.transaction_date}`,
        columns: [
          { key: 'id', header: 'Tx ID', sortable: true, sortValue: (r) => Number(r.transaction_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.transaction_id)}</span> },
          { key: 'links', header: 'Request / Stock', render: (r) => <div className="text-xs"><span className="font-medium text-slate-800">Req #{String(r.request_id)}</span> • <span className="text-slate-600">Stock #{String(r.stock_id)}</span></div> },
          { key: 'type', header: 'Type', render: (r) => <StatusBadge value={String(r.transaction_type)} /> },
          { key: 'units', header: 'Units', sortable: true, sortValue: (r) => Number(r.units_issued), render: (r) => <span className="font-semibold tabular-nums">{String(r.units_issued)}</span> },
          { key: 'date', header: 'Date', sortable: true, sortValue: (r) => String(r.transaction_date), render: (r) => <span className="text-xs tabular-nums">{String(r.transaction_date)}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge value={String(r.status)} /> },
        ],
      };

    case 'doctors':
      return {
        title: 'Medical Doctors',
        singularLabel: 'Doctor',
        subtitle: 'SQL table: doctor (maps specilization & licence_number)',
        createLabel: 'Add Doctor',
        searchPlaceholder: 'Search doctor, specialization, licence #, phone...',
        rows: db.doctors as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.doctor_id),
        filterDefs: [
          { key: 'hospitalId', label: 'Hospitals', options: db.hospitals.map((h) => ({ value: String(h.hospital_id), label: hospitalLabel(h.hospital_id) })) },
          { key: 'specialization', label: 'Specializations', options: [...new Set(db.doctors.map((d) => d.specialization))].sort().map((s) => ({ value: s, label: s })) },
        ],
        matchesFilters: (r, f) =>
          (!f.hospitalId || String(r.hospital_id) === f.hospitalId) &&
          (!f.specialization || r.specialization === f.specialization),
        searchableText: (r) => `${r.doctor_id} ${r.doctor_name} ${r.specialization} ${r.licence_number} ${r.phone} ${r.email}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.doctor_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.doctor_id)}</span> },
          { key: 'name', header: 'Doctor', sortable: true, sortValue: (r) => String(r.doctor_name), render: (r) => <div><div className="font-semibold text-slate-900">{String(r.doctor_name)}</div><div className="text-xs text-slate-500">{String(r.specialization)} • {String(r.experience)} yrs</div></div> },
          { key: 'hospital', header: 'Hospital', render: (r) => <span className="text-xs text-slate-700">{hospitalLabel(Number(r.hospital_id))}</span> },
          { key: 'licence', header: 'Licence #', render: (r) => <span className="font-mono text-xs">{String(r.licence_number)}</span> },
          { key: 'contact', header: 'Contact', render: (r) => <div className="text-xs"><div className="tabular-nums">{String(r.phone)}</div><div className="text-slate-500">{String(r.email)}</div></div> },
        ],
      };

    case 'staff':
      return {
        title: 'Blood Bank Staff',
        singularLabel: 'Staff Member',
        subtitle: 'SQL table: staff',
        createLabel: 'Add Staff',
        searchPlaceholder: 'Search staff name, role, address, phone...',
        rows: db.staff as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.staff_id),
        filterDefs: [
          { key: 'role', label: 'Roles', options: [...new Set(db.staff.map((s) => s.role))].sort().map((role) => ({ value: role, label: role })) },
          { key: 'gender', label: 'Genders', options: STAFF_GENDERS.map((g) => ({ value: g, label: g })) },
        ],
        matchesFilters: (r, f) => (!f.role || r.role === f.role) && (!f.gender || r.gender === f.gender),
        searchableText: (r) => `${r.staff_id} ${r.staff_name} ${r.role} ${r.address} ${r.phone} ${r.email}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.staff_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.staff_id)}</span> },
          { key: 'name', header: 'Name', sortable: true, sortValue: (r) => String(r.staff_name), render: (r) => <div><div className="font-semibold text-slate-900">{String(r.staff_name)}</div><div className="text-xs text-slate-500">{String(r.gender)}</div></div> },
          { key: 'role', header: 'Role', sortable: true, sortValue: (r) => String(r.role), render: (r) => <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">{String(r.role)}</span> },
          { key: 'salary', header: 'Salary', sortable: true, sortValue: (r) => Number(r.salary), render: (r) => <span className="font-medium tabular-nums">₹{Number(r.salary).toLocaleString()}</span> },
          { key: 'contact', header: 'Contact & Address', render: (r) => <div className="text-xs"><div className="tabular-nums">{String(r.phone)} • {String(r.email)}</div><div className="text-slate-500">{String(r.address)}</div></div> },
        ],
      };

    case 'blood-tests':
      return {
        title: 'Blood Screening Tests',
        singularLabel: 'Blood Test',
        subtitle: 'SQL table: blood_test (neutrally displays recorded screening values)',
        createLabel: 'Add Test Record',
        searchPlaceholder: 'Search donor, donation #, results, date...',
        rows: db.bloodTests as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.test_id),
        filterDefs: [
          { key: 'donorId', label: 'Donors', options: db.donors.map((d) => ({ value: String(d.donor_id), label: `#${d.donor_id} — ${d.name}` })) },
          { key: 'donationId', label: 'Donations', options: db.donations.map((d) => ({ value: String(d.donation_id), label: `Donation #${d.donation_id}` })) },
          {
            key: 'resultFlag',
            label: 'Result Summary',
            options: [
              { value: 'positive', label: 'Any Positive Result' },
              { value: 'negative', label: 'All Negative' },
            ],
          },
        ],
        matchesFilters: (r, f) => {
          if (f.donorId && String(r.donor_id) !== f.donorId) return false;
          if (f.donationId && String(r.donation_id) !== f.donationId) return false;
          if (f.resultFlag) {
            const hasPos =
              String(r.HIV_result).toLowerCase() === 'positive' ||
              String(r.Hepatitis_result).toLowerCase() === 'positive' ||
              String(r.malaria_result).toLowerCase() === 'positive';
            if (f.resultFlag === 'positive' && !hasPos) return false;
            if (f.resultFlag === 'negative' && hasPos) return false;
          }
          return true;
        },
        searchableText: (r) => `${r.test_id} ${r.donation_id} ${donorName(Number(r.donor_id))} ${r.blood_group} ${r.HIV_result} ${r.Hepatitis_result} ${r.malaria_result} ${r.test_date}`,
        columns: [
          { key: 'id', header: 'Test ID', sortable: true, sortValue: (r) => Number(r.test_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.test_id)}</span> },
          { key: 'donor', header: 'Donor / Donation', render: (r) => <div><div className="font-semibold text-slate-900">{donorName(Number(r.donor_id))}</div><div className="text-xs text-slate-500">Donation #{String(r.donation_id)}</div></div> },
          { key: 'blood_group', header: 'Group', render: (r) => <BloodGroupBadge group={String(r.blood_group)} /> },
          { key: 'hiv', header: 'HIV', render: (r) => <StatusBadge value={String(r.HIV_result)} /> },
          { key: 'hep', header: 'Hepatitis', render: (r) => <StatusBadge value={String(r.Hepatitis_result)} /> },
          { key: 'mal', header: 'Malaria', render: (r) => <StatusBadge value={String(r.malaria_result)} /> },
          { key: 'date', header: 'Test Date', sortable: true, sortValue: (r) => String(r.test_date), render: (r) => <span className="text-xs tabular-nums">{String(r.test_date)}</span> },
        ],
      };

    case 'appointments':
      return {
        title: 'Donor Appointments',
        singularLabel: 'Appointment',
        subtitle: 'SQL table: appointment (connects donor & blood_bank)',
        createLabel: 'Schedule Appointment',
        searchPlaceholder: 'Search donor, bank, purpose, remarks...',
        rows: db.appointments as unknown as Record<string, unknown>[],
        getRowId: (r) => Number(r.appointment_id),
        filterDefs: [
          { key: 'donorId', label: 'Donors', options: db.donors.map((d) => ({ value: String(d.donor_id), label: `#${d.donor_id} — ${d.name}` })) },
          { key: 'bankId', label: 'Blood Banks', options: db.bloodBanks.map((b) => ({ value: String(b.bank_id), label: b.bank_name })) },
          { key: 'status', label: 'Statuses', options: APPOINTMENT_STATUSES.map((s) => ({ value: s, label: s })) },
        ],
        matchesFilters: (r, f) =>
          (!f.donorId || String(r.donor_id) === f.donorId) &&
          (!f.bankId || String(r.bank_id) === f.bankId) &&
          (!f.status || r.appointment_status === f.status),
        searchableText: (r) => `${r.appointment_id} ${donorName(Number(r.donor_id))} ${bankName(Number(r.bank_id))} ${r.purpose} ${r.appointment_status} ${r.remarks ?? ''}`,
        columns: [
          { key: 'id', header: 'ID', sortable: true, sortValue: (r) => Number(r.appointment_id), render: (r) => <span className="font-mono text-xs text-slate-500">#{String(r.appointment_id)}</span> },
          { key: 'donor', header: 'Donor', render: (r) => <span className="font-semibold text-slate-900">{donorName(Number(r.donor_id))}</span> },
          { key: 'bank', header: 'Blood Bank', render: (r) => <span className="text-xs text-slate-700">{bankName(Number(r.bank_id))}</span> },
          { key: 'schedule', header: 'Date & Time', sortable: true, sortValue: (r) => `${r.appointment_date} ${r.appointment_time}`, render: (r) => <div className="text-xs tabular-nums"><div>{String(r.appointment_date)}</div><div className="text-slate-500">{String(r.appointment_time)}</div></div> },
          { key: 'purpose', header: 'Purpose & Remarks', render: (r) => <div className="text-xs"><div className="font-medium text-slate-800">{String(r.purpose)}</div><div className="text-slate-500">{r.remarks ? String(r.remarks) : '—'}</div></div> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge value={String(r.appointment_status)} /> },
        ],
      };
  }
}
