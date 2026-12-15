import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Link2, Pencil, X } from 'lucide-react';
import type { EntityDatabase, SectionId } from '../types/schema';
import { BloodGroupBadge, StatusBadge } from './ui/Badge';

export type EntitySectionId = Exclude<SectionId, 'overview'>;

interface RelatedGroup {
  title: string;
  targetSection: EntitySectionId;
  filterKey?: Record<string, string>;
  items: Array<{ id: string | number; label: string; meta?: string; status?: string }>;
}

interface EntityDetailDrawerProps {
  open: boolean;
  section: EntitySectionId | null;
  record: Record<string, unknown> | null;
  db: EntityDatabase;
  onClose: () => void;
  onEdit: () => void;
  onNavigate: (section: SectionId, filter?: Record<string, string>) => void;
}

export function EntityDetailDrawer({
  open,
  section,
  record,
  db,
  onClose,
  onEdit,
  onNavigate,
}: EntityDetailDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const relatedGroups = buildRelatedGroups(section, record, db);

  return (
    <AnimatePresence>
      {open && section && record && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Record details">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] dark:bg-black/65"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4 dark:border-neutral-800">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-red-700 uppercase dark:text-red-400">
                  {section.replace('-', ' ')} record
                </p>
                <h2 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-neutral-100">
                  {getRecordTitle(section, record)}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onEdit}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                  aria-label="Close detail drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-400">
                  Stored SQL Fields
                </h3>
                <dl className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50 dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-800/40">
                  {Object.entries(record).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs">
                      <dt className="font-mono text-slate-500 dark:text-neutral-400">{key}</dt>
                      <dd className="text-right font-medium text-slate-900 dark:text-neutral-100">
                        {key === 'blood_group' && value ? (
                          <BloodGroupBadge group={String(value)} />
                        ) : key.includes('status') || key.includes('result') || key === 'priority' || key === 'transaction_type' ? (
                          <StatusBadge value={String(value)} />
                        ) : value === null || value === '' ? (
                          <span className="text-slate-400 italic dark:text-neutral-500">NULL</span>
                        ) : (
                          String(value)
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {relatedGroups.length > 0 && (
                <div className="space-y-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-400">
                    <Link2 className="h-3.5 w-3.5 text-red-700 dark:text-red-400" />
                    Foreign-Key Relationships
                  </h3>
                  {relatedGroups.map((group) => (
                    <div
                      key={group.title}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-neutral-100">
                          {group.title} ({group.items.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigate(group.targetSection, group.filterKey);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                        >
                          Open section
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {group.items.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-400 dark:text-neutral-500">No linked records found.</p>
                      ) : (
                        <ul className="mt-2.5 space-y-2">
                          {group.items.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-neutral-900/70"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-800 dark:text-neutral-200">{item.label}</p>
                                {item.meta && <p className="truncate text-[11px] text-slate-500 dark:text-neutral-400">{item.meta}</p>}
                              </div>
                              {item.status && <StatusBadge value={item.status} />}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function getRecordTitle(section: EntitySectionId, record: Record<string, unknown>): string {
  switch (section) {
    case 'donors':
      return `#${record.donor_id} — ${record.name}`;
    case 'hospitals':
      return `Hospital #${record.hospital_id} — ${record.address}, ${record.city}`;
    case 'recipients':
      return `#${record.recipient_id} — ${record.name}`;
    case 'blood-banks':
      return `#${record.bank_id} — ${record.bank_name}`;
    case 'blood-stock':
      return `Stock Batch #${record.stock_id} (${record.blood_group} ${record.component_type})`;
    case 'donations':
      return `Donation #${record.donation_id} (${record.blood_group})`;
    case 'requests':
      return `Request #${record.request_id} (${record.blood_group})`;
    case 'transactions':
      return `Transaction #${record.transaction_id} (${record.transaction_type})`;
    case 'doctors':
      return `#${record.doctor_id} — ${record.doctor_name}`;
    case 'staff':
      return `#${record.staff_id} — ${record.staff_name}`;
    case 'blood-tests':
      return `Blood Test #${record.test_id}`;
    case 'appointments':
      return `Appointment #${record.appointment_id} (${record.purpose})`;
  }
}

function buildRelatedGroups(
  section: EntitySectionId | null,
  record: Record<string, unknown> | null,
  db: EntityDatabase,
): RelatedGroup[] {
  if (!section || !record) return [];

  if (section === 'donors') {
    const id = Number(record.donor_id);
    return [
      {
        title: 'Donations by Donor',
        targetSection: 'donations',
        filterKey: { donorId: String(id) },
        items: db.donations
          .filter((d) => d.donor_id === id)
          .map((d) => ({
            id: d.donation_id,
            label: `Donation #${d.donation_id} • ${d.blood_group} (${d.quantity} ml)`,
            meta: `${d.donation_date} • Hb ${d.hemoglobin_level}`,
            status: d.donation_status,
          })),
      },
      {
        title: 'Blood Tests',
        targetSection: 'blood-tests',
        filterKey: { donorId: String(id) },
        items: db.bloodTests
          .filter((t) => t.donor_id === id)
          .map((t) => ({
            id: t.test_id,
            label: `Test #${t.test_id} • Donation #${t.donation_id}`,
            meta: `${t.test_date} • HIV: ${t.HIV_result}, Hep: ${t.Hepatitis_result}, Mal: ${t.malaria_result}`,
          })),
      },
      {
        title: 'Appointments',
        targetSection: 'appointments',
        filterKey: { donorId: String(id) },
        items: db.appointments
          .filter((a) => a.donor_id === id)
          .map((a) => ({
            id: a.appointment_id,
            label: `#${a.appointment_id} • ${a.purpose}`,
            meta: `${a.appointment_date} ${a.appointment_time}`,
            status: a.appointment_status,
          })),
      },
    ];
  }

  if (section === 'hospitals') {
    const id = Number(record.hospital_id);
    return [
      {
        title: 'Recipients Registered at Hospital',
        targetSection: 'recipients',
        filterKey: { hospitalId: String(id) },
        items: db.recipients
          .filter((r) => r.hospital_id === id)
          .map((r) => ({
            id: r.recipient_id,
            label: `#${r.recipient_id} • ${r.name} (${r.blood_group})`,
            meta: `${r.city} • ${r.phone}`,
          })),
      },
      {
        title: 'Doctors Assigned to Hospital',
        targetSection: 'doctors',
        filterKey: { hospitalId: String(id) },
        items: db.doctors
          .filter((d) => d.hospital_id === id)
          .map((d) => ({
            id: d.doctor_id,
            label: `${d.doctor_name} (${d.specialization})`,
            meta: `Licence ${d.licence_number} • ${d.experience} yrs`,
          })),
      },
      {
        title: 'Blood Requests from Hospital',
        targetSection: 'requests',
        filterKey: { hospitalId: String(id) },
        items: db.requests
          .filter((r) => r.hospital_id === id)
          .map((r) => ({
            id: r.request_id,
            label: `Request #${r.request_id} • ${r.blood_group}`,
            meta: `${r.request_date} • Priority ${r.priority}`,
            status: r.request_status,
          })),
      },
    ];
  }

  if (section === 'blood-banks') {
    const id = Number(record.bank_id);
    return [
      {
        title: 'Available Stock Batches',
        targetSection: 'blood-stock',
        filterKey: { bankId: String(id) },
        items: db.bloodStock
          .filter((s) => s.bank_id === id)
          .map((s) => ({
            id: s.stock_id,
            label: `#${s.stock_id} • ${s.blood_group} ${s.component_type}`,
            meta: `${s.units_available} units • Exp ${s.expiry_date}`,
          })),
      },
      {
        title: 'Donations Received',
        targetSection: 'donations',
        filterKey: { bankId: String(id) },
        items: db.donations
          .filter((d) => d.bank_id === id)
          .map((d) => ({
            id: d.donation_id,
            label: `Donation #${d.donation_id} • ${d.blood_group} (${d.quantity} ml)`,
            meta: d.donation_date,
            status: d.donation_status,
          })),
      },
      {
        title: 'Scheduled Appointments',
        targetSection: 'appointments',
        filterKey: { bankId: String(id) },
        items: db.appointments
          .filter((a) => a.bank_id === id)
          .map((a) => ({
            id: a.appointment_id,
            label: `#${a.appointment_id} • ${a.purpose}`,
            meta: `${a.appointment_date} ${a.appointment_time}`,
            status: a.appointment_status,
          })),
      },
    ];
  }

  if (section === 'recipients') {
    const id = Number(record.recipient_id);
    const hospital = db.hospitals.find((h) => h.hospital_id === Number(record.hospital_id));
    return [
      {
        title: 'Partner Hospital',
        targetSection: 'hospitals',
        items: hospital
          ? [
              {
                id: hospital.hospital_id,
                label: `Hospital #${hospital.hospital_id} — ${hospital.address}, ${hospital.city}`,
                meta: `Reg #${hospital.register_number} • ${hospital.phone}`,
              },
            ]
          : [],
      },
      {
        title: 'Blood Requests for Recipient',
        targetSection: 'requests',
        items: db.requests
          .filter((r) => r.recipient_id === id)
          .map((r) => ({
            id: r.request_id,
            label: `Request #${r.request_id} • ${r.blood_group}`,
            meta: `${r.request_date} • ${r.priority}`,
            status: r.request_status,
          })),
      },
    ];
  }

  if (section === 'requests') {
    const id = Number(record.request_id);
    const recipient = db.recipients.find((r) => r.recipient_id === Number(record.recipient_id));
    const hospital = db.hospitals.find((h) => h.hospital_id === Number(record.hospital_id));
    return [
      {
        title: 'Recipient & Hospital',
        targetSection: 'recipients',
        items: [
          ...(recipient
            ? [
                {
                  id: `rec-${recipient.recipient_id}`,
                  label: `Recipient #${recipient.recipient_id}: ${recipient.name}`,
                  meta: `${recipient.blood_group} • ${recipient.city}`,
                },
              ]
            : []),
          ...(hospital
            ? [
                {
                  id: `hos-${hospital.hospital_id}`,
                  label: `Hospital #${hospital.hospital_id}: ${hospital.address}, ${hospital.city}`,
                  meta: `Reg #${hospital.register_number}`,
                },
              ]
            : []),
        ],
      },
      {
        title: 'Linked Blood Transactions',
        targetSection: 'transactions',
        filterKey: { requestId: String(id) },
        items: db.transactions
          .filter((t) => t.request_id === id)
          .map((t) => ({
            id: t.transaction_id,
            label: `Tx #${t.transaction_id} • ${t.transaction_type} (${t.units_issued} units)`,
            meta: `Stock #${t.stock_id} • ${t.transaction_date}`,
            status: t.status,
          })),
      },
    ];
  }

  if (section === 'blood-stock') {
    const id = Number(record.stock_id);
    const bank = db.bloodBanks.find((b) => b.bank_id === Number(record.bank_id));
    return [
      {
        title: 'Owning Blood Bank',
        targetSection: 'blood-banks',
        items: bank
          ? [
              {
                id: bank.bank_id,
                label: `${bank.bank_name} (#${bank.bank_id})`,
                meta: `${bank.address}, ${bank.city}`,
              },
            ]
          : [],
      },
      {
        title: 'Stock Transactions',
        targetSection: 'transactions',
        filterKey: { stockId: String(id) },
        items: db.transactions
          .filter((t) => t.stock_id === id)
          .map((t) => ({
            id: t.transaction_id,
            label: `Tx #${t.transaction_id} • ${t.transaction_type} (${t.units_issued} units)`,
            meta: `Request #${t.request_id} • ${t.transaction_date}`,
            status: t.status,
          })),
      },
    ];
  }

  if (section === 'donations') {
    const id = Number(record.donation_id);
    const donor = db.donors.find((d) => d.donor_id === Number(record.donor_id));
    const bank = db.bloodBanks.find((b) => b.bank_id === Number(record.bank_id));
    return [
      {
        title: 'Donor & Blood Bank',
        targetSection: 'donors',
        items: [
          ...(donor
            ? [{ id: `d-${donor.donor_id}`, label: `Donor #${donor.donor_id}: ${donor.name}`, meta: `${donor.blood_group} • ${donor.city}` }]
            : []),
          ...(bank
            ? [{ id: `b-${bank.bank_id}`, label: `Bank #${bank.bank_id}: ${bank.bank_name}`, meta: bank.city }]
            : []),
        ],
      },
      {
        title: 'Linked Blood Tests',
        targetSection: 'blood-tests',
        filterKey: { donationId: String(id) },
        items: db.bloodTests
          .filter((t) => t.donation_id === id)
          .map((t) => ({
            id: t.test_id,
            label: `Test #${t.test_id} (${t.test_date})`,
            meta: `HIV: ${t.HIV_result} • Hep: ${t.Hepatitis_result} • Malaria: ${t.malaria_result}`,
          })),
      },
    ];
  }

  if (section === 'doctors') {
    const hospital = db.hospitals.find((h) => h.hospital_id === Number(record.hospital_id));
    return [
      {
        title: 'Affiliated Hospital',
        targetSection: 'hospitals',
        items: hospital
          ? [
              {
                id: hospital.hospital_id,
                label: `Hospital #${hospital.hospital_id} — ${hospital.address}, ${hospital.city}`,
                meta: `Reg #${hospital.register_number} • ${hospital.phone}`,
              },
            ]
          : [],
      },
    ];
  }

  if (section === 'blood-tests') {
    const donor = db.donors.find((d) => d.donor_id === Number(record.donor_id));
    const donation = db.donations.find((d) => d.donation_id === Number(record.donation_id));
    return [
      {
        title: 'Donor & Donation Source',
        targetSection: 'donations',
        items: [
          ...(donor
            ? [{ id: `d-${donor.donor_id}`, label: `Donor #${donor.donor_id}: ${donor.name}`, meta: donor.blood_group }]
            : []),
          ...(donation
            ? [{ id: `don-${donation.donation_id}`, label: `Donation #${donation.donation_id}`, meta: `${donation.donation_date} • ${donation.quantity} ml`, status: donation.donation_status }]
            : []),
        ],
      },
    ];
  }

  if (section === 'appointments') {
    const donor = db.donors.find((d) => d.donor_id === Number(record.donor_id));
    const bank = db.bloodBanks.find((b) => b.bank_id === Number(record.bank_id));
    return [
      {
        title: 'Donor & Blood Bank',
        targetSection: 'donors',
        items: [
          ...(donor
            ? [{ id: `d-${donor.donor_id}`, label: `Donor #${donor.donor_id}: ${donor.name}`, meta: donor.phone }]
            : []),
          ...(bank
            ? [{ id: `b-${bank.bank_id}`, label: `Bank #${bank.bank_id}: ${bank.bank_name}`, meta: `${bank.address}, ${bank.city}` }]
            : []),
        ],
      },
    ];
  }

  if (section === 'transactions') {
    const req = db.requests.find((r) => r.request_id === Number(record.request_id));
    const stock = db.bloodStock.find((s) => s.stock_id === Number(record.stock_id));
    return [
      {
        title: 'Linked Request & Stock Batch',
        targetSection: 'requests',
        items: [
          ...(req
            ? [{ id: `req-${req.request_id}`, label: `Request #${req.request_id} (${req.blood_group})`, meta: `${req.request_date} • ${req.priority}`, status: req.request_status }]
            : []),
          ...(stock
            ? [{ id: `stk-${stock.stock_id}`, label: `Stock #${stock.stock_id}: ${stock.blood_group} ${stock.component_type}`, meta: `${stock.units_available} units available` }]
            : []),
        ],
      },
    ];
  }

  return [];
}
