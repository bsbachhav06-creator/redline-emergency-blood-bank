import { useState, type FormEvent } from 'react';
import {
  APPOINTMENT_STATUSES,
  BLOOD_GROUPS,
  COMPONENT_TYPES,
  DONATION_STATUSES,
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  STAFF_GENDERS,
  TEST_RESULTS,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  type EntityDatabase,
} from '../types/schema';
import {
  validateAppointment,
  validateBloodBank,
  validateBloodStock,
  validateBloodTest,
  validateDoctor,
  validateDonation,
  validateDonor,
  validateHospital,
  validateRecipient,
  validateRequest,
  validateStaff,
  validateTransaction,
  type ValidationErrors,
} from '../utils/validation';
import type { EntitySectionId } from './EntityDetailDrawer';
import { Modal } from './ui/Modal';

export interface FieldSpec {
  name: string;
  label: string;
  type: 'text' | 'number' | 'email' | 'date' | 'time' | 'select' | 'textarea';
  required?: boolean;
  readOnlyOnEdit?: boolean;
  placeholder?: string;
  hint?: string;
  options?: Array<{ value: string | number; label: string }>;
}

interface EntityFormModalProps {
  open: boolean;
  section: EntitySectionId;
  initialRecord: Record<string, unknown> | null;
  db: EntityDatabase;
  onClose: () => void;
  onSubmit: (values: Record<string, unknown>, isEdit: boolean) => Promise<void>;
}

export function EntityFormModal({
  open,
  section,
  initialRecord,
  db,
  onClose,
  onSubmit,
}: EntityFormModalProps) {
  const isEdit = Boolean(initialRecord);
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    initialRecord ? { ...initialRecord } : buildDefaultValues(section, db),
  );
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fields = buildFieldSpecs(section, db);

  const handleFieldChange = (name: string, nextValue: unknown) => {
    setValues((prev) => {
      const updated = { ...prev, [name]: nextValue };
      // Convenience defaults from FK selection without overriding manual edits silently
      if (!isEdit && section === 'donations' && name === 'donor_id') {
        const donor = db.donors.find((d) => d.donor_id === Number(nextValue));
        if (donor) updated.blood_group = donor.blood_group;
      }
      if (!isEdit && section === 'blood-tests' && name === 'donation_id') {
        const donation = db.donations.find((d) => d.donation_id === Number(nextValue));
        if (donation) {
          updated.donor_id = donation.donor_id;
          updated.blood_group = donation.blood_group;
        }
      }
      if (!isEdit && section === 'requests' && name === 'recipient_id') {
        const recipient = db.recipients.find((r) => r.recipient_id === Number(nextValue));
        if (recipient) {
          updated.hospital_id = recipient.hospital_id;
          updated.blood_group = recipient.blood_group;
        }
      }
      return updated;
    });
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = runValidation(section, values, db, isEdit);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(coercePayload(section, values), isEdit);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${isEdit ? 'Edit' : 'Create'} ${formatSectionSingular(section)}`}
      subtitle="Validated against the supplied MySQL schema constraints."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
          >
            {submitError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const fieldId = `field-${section}-${field.name}`;
            const val = values[field.name] ?? '';
            const err = errors[field.name];
            const disabled = isEdit && field.readOnlyOnEdit;
            const fullWidth = field.type === 'textarea';

            return (
              <div key={field.name} className={fullWidth ? 'sm:col-span-2' : ''}>
                <label htmlFor={fieldId} className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                  {field.label}
                  {field.required && <span className="ml-0.5 text-red-700 dark:text-red-400">*</span>}
                </label>

                {field.type === 'select' ? (
                  <select
                    id={fieldId}
                    value={String(val)}
                    disabled={disabled}
                    onChange={(e) => handleFieldChange(field.name, e.target.value)}
                    aria-invalid={Boolean(err)}
                    className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 dark:bg-neutral-800 dark:text-neutral-100 dark:disabled:bg-neutral-900 dark:disabled:text-neutral-500 ${
                      err ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                    }`}
                  >
                    <option value="">Select...</option>
                    {field.options?.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea
                    id={fieldId}
                    rows={2}
                    value={String(val)}
                    disabled={disabled}
                    placeholder={field.placeholder}
                    onChange={(e) => handleFieldChange(field.name, e.target.value)}
                    aria-invalid={Boolean(err)}
                    className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:disabled:bg-neutral-900 ${
                      err ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                    }`}
                  />
                ) : (
                  <input
                    id={fieldId}
                    type={field.type}
                    step={field.name === 'salary' ? '0.01' : undefined}
                    value={String(val)}
                    disabled={disabled}
                    placeholder={field.placeholder}
                    onChange={(e) => handleFieldChange(field.name, e.target.value)}
                    aria-invalid={Boolean(err)}
                    className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:disabled:bg-neutral-900 dark:disabled:text-neutral-500 ${
                      err ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                    }`}
                  />
                )}

                {field.hint && !err && (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400">{field.hint}</p>
                )}
                {err && (
                  <p role="alert" className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                    {err}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-red-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-900 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Record'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function formatSectionSingular(section: EntitySectionId): string {
  const labels: Record<EntitySectionId, string> = {
    donors: 'Donor',
    recipients: 'Recipient',
    hospitals: 'Hospital',
    'blood-banks': 'Blood Bank',
    'blood-stock': 'Blood Stock Batch',
    donations: 'Blood Donation',
    requests: 'Blood Request',
    transactions: 'Blood Transaction',
    doctors: 'Doctor',
    staff: 'Staff Member',
    'blood-tests': 'Blood Test',
    appointments: 'Appointment',
  };
  return labels[section];
}

function nextId<T>(rows: T[], getter: (r: T) => number): number {
  return rows.reduce((max, r) => Math.max(max, getter(r)), 0) + 1;
}

function buildDefaultValues(section: EntitySectionId, db: EntityDatabase): Record<string, unknown> {
  switch (section) {
    case 'donors':
      return {
        donor_id: nextId(db.donors, (d) => d.donor_id),
        name: '',
        age: 24,
        blood_group: 'O+',
        phone: '',
        city: 'Mumbai',
        email: '',
      };
    case 'hospitals':
      return {
        hospital_id: nextId(db.hospitals, (h) => h.hospital_id),
        address: '',
        city: 'Mumbai',
        phone: '',
        register_number: 1,
        contact_person: '',
      };
    case 'recipients':
      return {
        recipient_id: nextId(db.recipients, (r) => r.recipient_id),
        hospital_id: db.hospitals[0]?.hospital_id ?? '',
        name: '',
        age: 30,
        blood_group: 'O+',
        phone: '',
        city: 'Mumbai',
        gender: 'Female',
      };
    case 'blood-banks':
      return {
        bank_name: '',
        address: '',
        city: 'Mumbai',
        state: 'Maharashtra',
        phone: '',
        email: '',
      };
    case 'blood-stock':
      return {
        bank_id: db.bloodBanks[0]?.bank_id ?? '',
        blood_group: 'A+',
        component_type: 'Whole Blood',
        units_available: 10,
        collection_date: '2026-12-01',
        expiry_date: '2027-01-12',
      };
    case 'donations': {
      const firstDonor = db.donors[0];
      return {
        donor_id: firstDonor?.donor_id ?? '',
        bank_id: db.bloodBanks[0]?.bank_id ?? '',
        donation_date: '2026-12-01',
        blood_group: firstDonor?.blood_group ?? 'A+',
        quantity: 250,
        hemoglobin_level: 14,
        donation_status: 'pending',
      };
    }
    case 'requests': {
      const firstRecipient = db.recipients[0];
      return {
        recipient_id: firstRecipient?.recipient_id ?? '',
        hospital_id: firstRecipient?.hospital_id ?? db.hospitals[0]?.hospital_id ?? '',
        blood_group: firstRecipient?.blood_group ?? 'O+',
        request_date: '2026-12-01',
        priority: 'High',
        request_status: 'Pending',
      };
    }
    case 'transactions':
      return {
        request_id: db.requests[0]?.request_id ?? '',
        stock_id: db.bloodStock[0]?.stock_id ?? '',
        transaction_date: '2026-12-01',
        units_issued: 1,
        transaction_type: 'Issue',
        status: 'Pending',
      };
    case 'doctors':
      return {
        doctor_name: '',
        specialization: 'General',
        hospital_id: db.hospitals[0]?.hospital_id ?? '',
        phone: '',
        email: '',
        experience: 5,
        licence_number: '',
      };
    case 'staff':
      return {
        staff_name: '',
        gender: 'Female',
        phone: '',
        email: '',
        address: '',
        role: 'Nurse',
        salary: 22000,
      };
    case 'blood-tests': {
      const firstDon = db.donations[0];
      return {
        donation_id: firstDon?.donation_id ?? '',
        donor_id: firstDon?.donor_id ?? db.donors[0]?.donor_id ?? '',
        blood_group: firstDon?.blood_group ?? 'A+',
        HIV_result: 'Negative',
        Hepatitis_result: 'Negative',
        malaria_result: 'Negative',
        test_date: '2026-12-01',
      };
    }
    case 'appointments':
      return {
        donor_id: db.donors[0]?.donor_id ?? '',
        bank_id: db.bloodBanks[0]?.bank_id ?? '',
        appointment_date: '2026-12-12',
        appointment_time: '10:00:00',
        purpose: 'Blood Donation',
        appointment_status: 'Scheduled',
        remarks: '',
      };
  }
}

function buildFieldSpecs(section: EntitySectionId, db: EntityDatabase): FieldSpec[] {
  const bloodGroupOptions = BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg }));
  const hospitalOptions = db.hospitals.map((h) => ({
    value: h.hospital_id,
    label: `#${h.hospital_id} — ${h.address}, ${h.city}`,
  }));
  const donorOptions = db.donors.map((d) => ({
    value: d.donor_id,
    label: `#${d.donor_id} — ${d.name} (${d.blood_group})`,
  }));
  const bankOptions = db.bloodBanks.map((b) => ({
    value: b.bank_id,
    label: `#${b.bank_id} — ${b.bank_name} (${b.city})`,
  }));
  const recipientOptions = db.recipients.map((r) => ({
    value: r.recipient_id,
    label: `#${r.recipient_id} — ${r.name} (${r.blood_group})`,
  }));
  const donationOptions = db.donations.map((d) => ({
    value: d.donation_id,
    label: `Donation #${d.donation_id} — Donor #${d.donor_id} (${d.blood_group}, ${d.donation_date})`,
  }));
  const requestOptions = db.requests.map((r) => ({
    value: r.request_id,
    label: `Request #${r.request_id} — ${r.blood_group} (${r.priority}, ${r.request_status})`,
  }));
  const stockOptions = db.bloodStock.map((s) => ({
    value: s.stock_id,
    label: `Stock #${s.stock_id} — ${s.blood_group} ${s.component_type} (${s.units_available} units)`,
  }));

  switch (section) {
    case 'donors':
      return [
        { name: 'donor_id', label: 'Donor ID', type: 'number', required: true, readOnlyOnEdit: true, hint: 'Manual integer PK (no AUTO_INCREMENT in SQL).' },
        { name: 'name', label: 'Full Name', type: 'text', required: true, placeholder: 'e.g. Rohi Sharma' },
        { name: 'age', label: 'Age', type: 'number', required: true, hint: 'Must be >= 18.' },
        { name: 'blood_group', label: 'Blood Group', type: 'select', required: true, options: bloodGroupOptions },
        { name: 'phone', label: 'Phone', type: 'text', required: true, placeholder: '10-15 digits (unique)' },
        { name: 'city', label: 'City', type: 'text', placeholder: 'Default: Unknown' },
        { name: 'email', label: 'Email', type: 'email', required: true, placeholder: 'donor@example.com' },
      ];
    case 'hospitals':
      return [
        { name: 'hospital_id', label: 'Hospital ID', type: 'number', required: true, readOnlyOnEdit: true, hint: 'Manual integer PK (no AUTO_INCREMENT in SQL).' },
        { name: 'address', label: 'Address (SQL: Address)', type: 'text', required: true, placeholder: 'Street / Campus' },
        { name: 'city', label: 'City', type: 'text', required: true },
        { name: 'phone', label: 'Phone', type: 'text', required: true, hint: 'Unique, max 10 chars (char(10)).' },
        { name: 'register_number', label: 'Register Number', type: 'number', required: true },
        { name: 'contact_person', label: 'Contact Person (SQL: contact_persson)', type: 'text', required: true, hint: 'Max 20 chars.' },
      ];
    case 'recipients':
      return [
        { name: 'recipient_id', label: 'Recipient ID', type: 'number', required: true, readOnlyOnEdit: true, hint: 'Manual integer PK in SQL.' },
        { name: 'hospital_id', label: 'Hospital', type: 'select', required: true, options: hospitalOptions },
        { name: 'name', label: 'Full Name', type: 'text', required: true },
        { name: 'age', label: 'Age', type: 'number', required: true, hint: 'Integer >= 0.' },
        { name: 'blood_group', label: 'Blood Group', type: 'select', required: true, options: bloodGroupOptions },
        { name: 'gender', label: 'Gender', type: 'select', required: true, options: ['Male', 'Female', 'Other'].map((g) => ({ value: g, label: g })) },
        { name: 'phone', label: 'Phone', type: 'text', required: true },
        { name: 'city', label: 'City', type: 'text', placeholder: 'Default: Unknown' },
      ];
    case 'blood-banks':
      return [
        { name: 'bank_name', label: 'Bank Name', type: 'text', required: true },
        { name: 'address', label: 'Address', type: 'text', required: true },
        { name: 'city', label: 'City', type: 'text', required: true },
        { name: 'state', label: 'State', type: 'text', required: true },
        { name: 'phone', label: 'Phone', type: 'text', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true, hint: 'Must be unique.' },
      ];
    case 'blood-stock':
      return [
        { name: 'bank_id', label: 'Blood Bank', type: 'select', required: true, options: bankOptions },
        { name: 'blood_group', label: 'Blood Group', type: 'select', required: true, options: bloodGroupOptions },
        { name: 'component_type', label: 'Component Type', type: 'select', required: true, options: COMPONENT_TYPES.map((c) => ({ value: c, label: c })) },
        { name: 'units_available', label: 'Units Available', type: 'number', required: true },
        { name: 'collection_date', label: 'Collection Date', type: 'date', required: true },
        { name: 'expiry_date', label: 'Expiry Date', type: 'date', required: true },
      ];
    case 'donations':
      return [
        { name: 'donor_id', label: 'Donor', type: 'select', required: true, options: donorOptions },
        { name: 'bank_id', label: 'Blood Bank', type: 'select', required: true, options: bankOptions },
        { name: 'donation_date', label: 'Donation Date', type: 'date', required: true },
        { name: 'blood_group', label: 'Blood Group', type: 'select', required: true, options: bloodGroupOptions },
        { name: 'quantity', label: 'Quantity (ml)', type: 'number', required: true, hint: 'Integer 1–349 (SQL CHECK quantity < 350).' },
        { name: 'hemoglobin_level', label: 'Hemoglobin Level', type: 'number', required: true, hint: 'Stored as integer in SQL.' },
        { name: 'donation_status', label: 'Status', type: 'select', required: true, options: DONATION_STATUSES.map((s) => ({ value: s, label: s })) },
      ];
    case 'requests':
      return [
        { name: 'recipient_id', label: 'Recipient', type: 'select', required: true, options: recipientOptions },
        { name: 'hospital_id', label: 'Hospital', type: 'select', required: true, options: hospitalOptions },
        { name: 'blood_group', label: 'Blood Group', type: 'select', required: true, options: bloodGroupOptions },
        { name: 'request_date', label: 'Request Date', type: 'date', required: true },
        { name: 'priority', label: 'Priority', type: 'select', required: true, options: REQUEST_PRIORITIES.map((p) => ({ value: p, label: p })) },
        { name: 'request_status', label: 'Request Status', type: 'select', required: true, options: REQUEST_STATUSES.map((s) => ({ value: s, label: s })) },
      ];
    case 'transactions':
      return [
        { name: 'request_id', label: 'Blood Request', type: 'select', required: true, options: requestOptions },
        { name: 'stock_id', label: 'Stock Batch', type: 'select', required: true, options: stockOptions },
        { name: 'transaction_date', label: 'Transaction Date', type: 'date', required: true },
        { name: 'units_issued', label: 'Units Issued', type: 'number', required: true },
        { name: 'transaction_type', label: 'Transaction Type', type: 'select', required: true, options: TRANSACTION_TYPES.map((t) => ({ value: t, label: t })) },
        { name: 'status', label: 'Status', type: 'select', required: true, options: TRANSACTION_STATUSES.map((s) => ({ value: s, label: s })) },
      ];
    case 'doctors':
      return [
        { name: 'doctor_name', label: 'Doctor Name', type: 'text', required: true },
        { name: 'specialization', label: 'Specialization (SQL: specilization)', type: 'text', required: true },
        { name: 'hospital_id', label: 'Hospital', type: 'select', required: true, options: hospitalOptions },
        { name: 'phone', label: 'Phone', type: 'text', required: true, hint: 'Exactly 10 characters (unique).' },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'experience', label: 'Experience (years)', type: 'number', required: true },
        { name: 'licence_number', label: 'Licence Number', type: 'text', required: true, hint: 'Unique identifier.' },
      ];
    case 'staff':
      return [
        { name: 'staff_name', label: 'Staff Name', type: 'text', required: true },
        { name: 'gender', label: 'Gender', type: 'select', required: true, options: STAFF_GENDERS.map((g) => ({ value: g, label: g })) },
        { name: 'phone', label: 'Phone', type: 'text', required: true, hint: 'Exactly 10 characters (unique).' },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'address', label: 'Address', type: 'text', required: true },
        { name: 'role', label: 'Role', type: 'text', required: true },
        { name: 'salary', label: 'Salary', type: 'number', required: true, hint: 'Decimal > 0.' },
      ];
    case 'blood-tests':
      return [
        { name: 'donation_id', label: 'Donation Record', type: 'select', required: true, options: donationOptions },
        { name: 'donor_id', label: 'Donor', type: 'select', required: true, options: donorOptions },
        { name: 'blood_group', label: 'Blood Group', type: 'select', required: true, options: bloodGroupOptions },
        { name: 'HIV_result', label: 'HIV Result', type: 'select', required: true, options: TEST_RESULTS.map((r) => ({ value: r, label: r })) },
        { name: 'Hepatitis_result', label: 'Hepatitis Result', type: 'select', required: true, options: TEST_RESULTS.map((r) => ({ value: r, label: r })) },
        { name: 'malaria_result', label: 'Malaria Result', type: 'select', required: true, options: TEST_RESULTS.map((r) => ({ value: r, label: r })) },
        { name: 'test_date', label: 'Test Date', type: 'date', required: true },
      ];
    case 'appointments':
      return [
        { name: 'donor_id', label: 'Donor', type: 'select', required: true, options: donorOptions },
        { name: 'bank_id', label: 'Blood Bank', type: 'select', required: true, options: bankOptions },
        { name: 'appointment_date', label: 'Appointment Date', type: 'date', required: true },
        { name: 'appointment_time', label: 'Appointment Time', type: 'time', required: true },
        { name: 'purpose', label: 'Purpose', type: 'text', required: true, placeholder: 'Blood Donation / Health Checkup' },
        { name: 'appointment_status', label: 'Status', type: 'select', required: true, options: APPOINTMENT_STATUSES.map((s) => ({ value: s, label: s })) },
        { name: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Optional notes (max 255 chars)' },
      ];
  }
}

function runValidation(
  section: EntitySectionId,
  values: Record<string, unknown>,
  db: EntityDatabase,
  isEdit: boolean,
): ValidationErrors {
  switch (section) {
    case 'donors':
      return validateDonor(values, db, isEdit ? Number(values.donor_id) : undefined);
    case 'hospitals':
      return validateHospital(values, db, isEdit ? Number(values.hospital_id) : undefined);
    case 'recipients':
      return validateRecipient(values, db, isEdit ? Number(values.recipient_id) : undefined);
    case 'blood-banks':
      return validateBloodBank(values, db, isEdit ? Number(values.bank_id) : undefined);
    case 'blood-stock':
      return validateBloodStock(values, db);
    case 'donations':
      return validateDonation(values, db);
    case 'requests':
      return validateRequest(values, db);
    case 'transactions':
      return validateTransaction(values, db);
    case 'doctors':
      return validateDoctor(values, db, isEdit ? Number(values.doctor_id) : undefined);
    case 'staff':
      return validateStaff(values, db, isEdit ? Number(values.staff_id) : undefined);
    case 'blood-tests':
      return validateBloodTest(values, db);
    case 'appointments':
      return validateAppointment(values, db);
  }
}

function coercePayload(section: EntitySectionId, values: Record<string, unknown>): Record<string, unknown> {
  const v = { ...values };
  switch (section) {
    case 'donors':
      return {
        ...v,
        donor_id: Number(v.donor_id),
        age: Number(v.age),
        city: String(v.city ?? '').trim() || 'Unknown',
      };
    case 'hospitals':
      return {
        ...v,
        hospital_id: Number(v.hospital_id),
        register_number: Number(v.register_number),
      };
    case 'recipients':
      return {
        ...v,
        recipient_id: Number(v.recipient_id),
        hospital_id: Number(v.hospital_id),
        age: Number(v.age),
        city: String(v.city ?? '').trim() || 'Unknown',
      };
    case 'blood-stock':
      return {
        ...v,
        bank_id: Number(v.bank_id),
        units_available: Number(v.units_available),
      };
    case 'donations':
      return {
        ...v,
        donor_id: Number(v.donor_id),
        bank_id: Number(v.bank_id),
        quantity: Number(v.quantity),
        hemoglobin_level: Number(v.hemoglobin_level),
      };
    case 'requests':
      return {
        ...v,
        recipient_id: Number(v.recipient_id),
        hospital_id: Number(v.hospital_id),
      };
    case 'transactions':
      return {
        ...v,
        request_id: Number(v.request_id),
        stock_id: Number(v.stock_id),
        units_issued: Number(v.units_issued),
      };
    case 'doctors':
      return {
        ...v,
        hospital_id: Number(v.hospital_id),
        experience: Number(v.experience),
      };
    case 'staff':
      return {
        ...v,
        salary: Number(v.salary),
      };
    case 'blood-tests':
      return {
        ...v,
        donation_id: Number(v.donation_id),
        donor_id: Number(v.donor_id),
      };
    case 'appointments': {
      const t = String(v.appointment_time ?? '');
      return {
        ...v,
        donor_id: Number(v.donor_id),
        bank_id: Number(v.bank_id),
        appointment_time: t.length === 5 ? `${t}:00` : t,
        remarks: String(v.remarks ?? '').trim() || null,
      };
    }
    default:
      return v;
  }
}
