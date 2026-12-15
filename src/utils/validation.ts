import {
  APPOINTMENT_STATUSES,
  BLOOD_GROUPS,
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
  type Staff,
} from '../types/schema';

export type ValidationErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || String(value).trim() === '';
}

function validateUnique(
  errors: ValidationErrors,
  field: string,
  value: string,
  existingValues: Array<{ id: number; val: string }>,
  currentId?: number,
  label?: string,
) {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return;
  const conflict = existingValues.find(
    (item) => item.id !== currentId && item.val.trim().toLowerCase() === normalized,
  );
  if (conflict) {
    errors[field] = `${label ?? field} must be unique (already used by record #${conflict.id}).`;
  }
}

export function validateDonor(
  input: Partial<Donor>,
  db: EntityDatabase,
  editingId?: number,
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.donor_id === undefined || !Number.isInteger(Number(input.donor_id)) || Number(input.donor_id) <= 0) {
    errors.donor_id = 'Donor ID must be a positive integer (manual PK in SQL schema).';
  } else if (editingId === undefined && db.donors.some((d) => d.donor_id === Number(input.donor_id))) {
    errors.donor_id = `Donor ID #${input.donor_id} already exists.`;
  }

  if (isBlank(input.name)) errors.name = 'Name is required.';
  else if (String(input.name).length > 100) errors.name = 'Name cannot exceed 100 characters.';

  const age = Number(input.age);
  if (isBlank(input.age) || !Number.isInteger(age) || age < 18) {
    errors.age = 'Age must be an integer >= 18 (SQL check constraint).';
  }

  if (isBlank(input.blood_group)) errors.blood_group = 'Blood group is required.';
  else if (String(input.blood_group).length > 10) errors.blood_group = 'Max 10 characters.';

  if (isBlank(input.phone)) errors.phone = 'Phone is required.';
  else if (String(input.phone).length > 15) errors.phone = 'Phone cannot exceed 15 characters.';
  else validateUnique(errors, 'phone', String(input.phone), db.donors.map((d) => ({ id: d.donor_id, val: d.phone })), editingId, 'Phone');

  if (input.city && String(input.city).length > 50) errors.city = 'City cannot exceed 50 characters.';

  if (isBlank(input.email)) errors.email = 'Email is required.';
  else if (!EMAIL_RE.test(String(input.email))) errors.email = 'Enter a valid email address.';
  else if (String(input.email).length > 100) errors.email = 'Email cannot exceed 100 characters.';
  else validateUnique(errors, 'email', String(input.email), db.donors.map((d) => ({ id: d.donor_id, val: d.email })), editingId, 'Email');

  return errors;
}

export function validateHospital(
  input: Partial<Hospital>,
  db: EntityDatabase,
  editingId?: number,
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.hospital_id === undefined || !Number.isInteger(Number(input.hospital_id)) || Number(input.hospital_id) <= 0) {
    errors.hospital_id = 'Hospital ID must be a positive integer (manual PK in SQL schema).';
  } else if (editingId === undefined && db.hospitals.some((h) => h.hospital_id === Number(input.hospital_id))) {
    errors.hospital_id = `Hospital ID #${input.hospital_id} already exists.`;
  }

  if (isBlank(input.address)) errors.address = 'Address is required.';
  if (isBlank(input.city)) errors.city = 'City is required.';
  else if (String(input.city).length > 30) errors.city = 'City cannot exceed 30 characters.';

  if (isBlank(input.phone)) {
    errors.phone = 'Phone is required (char(10) unique in SQL).';
  } else if (String(input.phone).trim().length > 10) {
    errors.phone = 'Phone cannot exceed 10 characters (char(10) in SQL).';
  } else {
    validateUnique(errors, 'phone', String(input.phone), db.hospitals.map((h) => ({ id: h.hospital_id, val: h.phone })), editingId, 'Phone');
  }

  const reg = Number(input.register_number);
  if (isBlank(input.register_number) || !Number.isInteger(reg) || reg < 0) {
    errors.register_number = 'Register number must be a non-negative integer.';
  }

  if (isBlank(input.contact_person)) errors.contact_person = 'Contact person is required.';
  else if (String(input.contact_person).length > 20) errors.contact_person = 'Max 20 characters (SQL contact_persson).';

  return errors;
}

export function validateRecipient(
  input: Partial<Recipient>,
  db: EntityDatabase,
  editingId?: number,
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.recipient_id === undefined || !Number.isInteger(Number(input.recipient_id)) || Number(input.recipient_id) <= 0) {
    errors.recipient_id = 'Recipient ID must be a positive integer (manual PK in SQL schema).';
  } else if (editingId === undefined && db.recipients.some((r) => r.recipient_id === Number(input.recipient_id))) {
    errors.recipient_id = `Recipient ID #${input.recipient_id} already exists.`;
  }

  if (!db.hospitals.some((h) => h.hospital_id === Number(input.hospital_id))) {
    errors.hospital_id = 'Select a valid hospital (FK constraint).';
  }
  if (isBlank(input.name)) errors.name = 'Name is required.';
  else if (String(input.name).length > 100) errors.name = 'Name cannot exceed 100 characters.';

  const age = Number(input.age);
  if (isBlank(input.age) || !Number.isInteger(age) || age < 0) {
    errors.age = 'Age must be an integer >= 0.';
  }
  if (isBlank(input.blood_group)) errors.blood_group = 'Blood group is required.';
  if (isBlank(input.gender)) errors.gender = 'Gender is required.';
  else if (String(input.gender).length > 20) errors.gender = 'Gender cannot exceed 20 characters.';

  if (isBlank(input.phone)) errors.phone = 'Phone is required.';
  else if (String(input.phone).length > 15) errors.phone = 'Phone cannot exceed 15 characters.';
  else validateUnique(errors, 'phone', String(input.phone), db.recipients.map((r) => ({ id: r.recipient_id, val: r.phone })), editingId, 'Phone');

  if (input.city && String(input.city).length > 50) errors.city = 'City cannot exceed 50 characters.';
  return errors;
}

export function validateBloodBank(
  input: Partial<BloodBank>,
  db: EntityDatabase,
  editingId?: number,
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (isBlank(input.bank_name)) errors.bank_name = 'Bank name is required.';
  else if (String(input.bank_name).length > 100) errors.bank_name = 'Max 100 characters.';
  if (isBlank(input.address)) errors.address = 'Address is required.';
  else if (String(input.address).length > 200) errors.address = 'Max 200 characters.';
  if (isBlank(input.city)) errors.city = 'City is required.';
  else if (String(input.city).length > 50) errors.city = 'Max 50 characters.';
  if (isBlank(input.state)) errors.state = 'State is required.';
  else if (String(input.state).length > 50) errors.state = 'Max 50 characters.';
  if (isBlank(input.phone)) errors.phone = 'Phone is required.';
  else if (String(input.phone).length > 15) errors.phone = 'Max 15 characters.';
  if (isBlank(input.email)) errors.email = 'Email is required.';
  else if (!EMAIL_RE.test(String(input.email))) errors.email = 'Enter a valid email address.';
  else if (String(input.email).length > 100) errors.email = 'Max 100 characters.';
  else validateUnique(errors, 'email', String(input.email), db.bloodBanks.map((b) => ({ id: b.bank_id, val: b.email })), editingId, 'Email');
  return errors;
}

export function validateBloodStock(input: Partial<BloodStock>, db: EntityDatabase): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!db.bloodBanks.some((b) => b.bank_id === Number(input.bank_id))) {
    errors.bank_id = 'Select a valid blood bank (FK constraint).';
  }
  if (isBlank(input.blood_group)) errors.blood_group = 'Blood group is required.';
  else if (String(input.blood_group).length > 5) errors.blood_group = 'Max 5 characters.';
  if (isBlank(input.component_type)) errors.component_type = 'Component type is required.';
  else if (String(input.component_type).length > 50) errors.component_type = 'Max 50 characters.';

  const units = Number(input.units_available);
  if (isBlank(input.units_available) || !Number.isInteger(units) || units < 0) {
    errors.units_available = 'Units available must be a non-negative integer.';
  }
  if (!DATE_RE.test(String(input.collection_date ?? ''))) {
    errors.collection_date = 'Valid collection date (YYYY-MM-DD) is required.';
  }
  if (!DATE_RE.test(String(input.expiry_date ?? ''))) {
    errors.expiry_date = 'Valid expiry date (YYYY-MM-DD) is required.';
  } else if (
    DATE_RE.test(String(input.collection_date ?? '')) &&
    String(input.expiry_date) < String(input.collection_date)
  ) {
    errors.expiry_date = 'Expiry date cannot precede collection date.';
  }
  return errors;
}

export function validateDonation(input: Partial<BloodDonation>, db: EntityDatabase): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!db.donors.some((d) => d.donor_id === Number(input.donor_id))) {
    errors.donor_id = 'Select a valid donor (FK constraint).';
  }
  if (!db.bloodBanks.some((b) => b.bank_id === Number(input.bank_id))) {
    errors.bank_id = 'Select a valid blood bank (FK constraint).';
  }
  if (!DATE_RE.test(String(input.donation_date ?? ''))) {
    errors.donation_date = 'Valid donation date is required.';
  }
  if (isBlank(input.blood_group)) errors.blood_group = 'Blood group is required.';
  else if (String(input.blood_group).length > 3) errors.blood_group = 'Max 3 characters (SQL varchar(3)).';

  const qty = Number(input.quantity);
  if (isBlank(input.quantity) || !Number.isInteger(qty) || qty <= 0 || qty >= 350) {
    errors.quantity = 'Quantity must be an integer between 1 and 349 ml (SQL CHECK quantity < 350).';
  }
  const hb = Number(input.hemoglobin_level);
  if (isBlank(input.hemoglobin_level) || !Number.isInteger(hb) || hb <= 0) {
    errors.hemoglobin_level = 'Hemoglobin level must be a positive integer (SQL int).';
  }
  if (!DONATION_STATUSES.includes(input.donation_status as (typeof DONATION_STATUSES)[number])) {
    errors.donation_status = 'Status must be pending or done.';
  }
  return errors;
}

export function validateRequest(input: Partial<BloodRequest>, db: EntityDatabase): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!db.recipients.some((r) => r.recipient_id === Number(input.recipient_id))) {
    errors.recipient_id = 'Select a valid recipient (FK constraint).';
  }
  if (!db.hospitals.some((h) => h.hospital_id === Number(input.hospital_id))) {
    errors.hospital_id = 'Select a valid hospital (FK constraint).';
  }
  if (!BLOOD_GROUPS.includes(input.blood_group as (typeof BLOOD_GROUPS)[number])) {
    errors.blood_group = 'Select one of the 8 standard blood groups (SQL ENUM).';
  }
  if (!DATE_RE.test(String(input.request_date ?? ''))) {
    errors.request_date = 'Valid request date is required.';
  }
  if (!REQUEST_PRIORITIES.includes(input.priority as (typeof REQUEST_PRIORITIES)[number])) {
    errors.priority = 'Priority must be High or Low.';
  }
  if (!REQUEST_STATUSES.includes(input.request_status as (typeof REQUEST_STATUSES)[number])) {
    errors.request_status = 'Status must be Pending or Done.';
  }
  return errors;
}

export function validateTransaction(input: Partial<BloodTransaction>, db: EntityDatabase): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!db.requests.some((r) => r.request_id === Number(input.request_id))) {
    errors.request_id = 'Select a valid blood request (FK constraint).';
  }
  if (!db.bloodStock.some((s) => s.stock_id === Number(input.stock_id))) {
    errors.stock_id = 'Select a valid stock batch (FK constraint).';
  }
  if (!DATE_RE.test(String(input.transaction_date ?? ''))) {
    errors.transaction_date = 'Valid transaction date is required.';
  }
  const units = Number(input.units_issued);
  if (isBlank(input.units_issued) || !Number.isInteger(units) || units <= 0) {
    errors.units_issued = 'Units issued must be a positive integer.';
  }
  if (!TRANSACTION_TYPES.includes(input.transaction_type as (typeof TRANSACTION_TYPES)[number])) {
    errors.transaction_type = 'Select a valid transaction type.';
  }
  if (!TRANSACTION_STATUSES.includes(input.status as (typeof TRANSACTION_STATUSES)[number])) {
    errors.status = 'Status must be Pending or Completed.';
  }
  return errors;
}

export function validateDoctor(
  input: Partial<Doctor>,
  db: EntityDatabase,
  editingId?: number,
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (isBlank(input.doctor_name)) errors.doctor_name = 'Doctor name is required.';
  else if (String(input.doctor_name).length > 100) errors.doctor_name = 'Max 100 characters.';

  if (isBlank(input.specialization)) errors.specialization = 'Specialization is required.';
  else if (String(input.specialization).length > 100) errors.specialization = 'Max 100 characters.';

  if (!db.hospitals.some((h) => h.hospital_id === Number(input.hospital_id))) {
    errors.hospital_id = 'Select a valid hospital (FK constraint).';
  }

  const phone = String(input.phone ?? '').trim();
  if (phone.length !== 10) {
    errors.phone = 'Phone must be exactly 10 characters (SQL CHECK length(phone) = 10).';
  } else {
    validateUnique(errors, 'phone', phone, db.doctors.map((d) => ({ id: d.doctor_id, val: d.phone })), editingId, 'Phone');
  }

  if (isBlank(input.email)) errors.email = 'Email is required.';
  else if (!EMAIL_RE.test(String(input.email))) errors.email = 'Enter a valid email address.';
  else validateUnique(errors, 'email', String(input.email), db.doctors.map((d) => ({ id: d.doctor_id, val: d.email })), editingId, 'Email');

  const exp = Number(input.experience);
  if (isBlank(input.experience) || !Number.isInteger(exp) || exp < 0) {
    errors.experience = 'Experience must be an integer >= 0.';
  }

  if (isBlank(input.licence_number)) errors.licence_number = 'Licence number is required.';
  else if (String(input.licence_number).length > 50) errors.licence_number = 'Max 50 characters.';
  else validateUnique(errors, 'licence_number', String(input.licence_number), db.doctors.map((d) => ({ id: d.doctor_id, val: d.licence_number })), editingId, 'Licence number');

  return errors;
}

export function validateStaff(
  input: Partial<Staff>,
  db: EntityDatabase,
  editingId?: number,
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (isBlank(input.staff_name)) errors.staff_name = 'Staff name is required.';
  else if (String(input.staff_name).length > 100) errors.staff_name = 'Max 100 characters.';

  if (!STAFF_GENDERS.includes(input.gender as (typeof STAFF_GENDERS)[number])) {
    errors.gender = 'Gender must be Male, Female, or Other.';
  }

  const phone = String(input.phone ?? '').trim();
  if (phone.length !== 10) {
    errors.phone = 'Phone must be exactly 10 characters (SQL CHECK length(phone) = 10).';
  } else {
    validateUnique(errors, 'phone', phone, db.staff.map((s) => ({ id: s.staff_id, val: s.phone })), editingId, 'Phone');
  }

  if (isBlank(input.email)) errors.email = 'Email is required.';
  else if (!EMAIL_RE.test(String(input.email))) errors.email = 'Enter a valid email address.';
  else validateUnique(errors, 'email', String(input.email), db.staff.map((s) => ({ id: s.staff_id, val: s.email })), editingId, 'Email');

  if (isBlank(input.address)) errors.address = 'Address is required.';
  else if (String(input.address).length > 255) errors.address = 'Max 255 characters.';

  if (isBlank(input.role)) errors.role = 'Role is required.';
  else if (String(input.role).length > 50) errors.role = 'Max 50 characters.';

  const salary = Number(input.salary);
  if (isBlank(input.salary) || Number.isNaN(salary) || salary <= 0) {
    errors.salary = 'Salary must be greater than 0 (SQL CHECK salary > 0).';
  }
  return errors;
}

export function validateBloodTest(input: Partial<BloodTest>, db: EntityDatabase): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!db.donations.some((d) => d.donation_id === Number(input.donation_id))) {
    errors.donation_id = 'Select a valid donation record (FK constraint).';
  }
  if (!db.donors.some((d) => d.donor_id === Number(input.donor_id))) {
    errors.donor_id = 'Select a valid donor (FK constraint).';
  }
  if (isBlank(input.blood_group)) errors.blood_group = 'Blood group is required.';
  else if (String(input.blood_group).length > 5) errors.blood_group = 'Max 5 characters.';
  if (isBlank(input.HIV_result)) errors.HIV_result = 'HIV result is required.';
  if (isBlank(input.Hepatitis_result)) errors.Hepatitis_result = 'Hepatitis result is required.';
  if (isBlank(input.malaria_result)) errors.malaria_result = 'Malaria result is required.';
  if (!DATE_RE.test(String(input.test_date ?? ''))) {
    errors.test_date = 'Valid test date is required.';
  }
  return errors;
}

export function validateAppointment(input: Partial<Appointment>, db: EntityDatabase): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!db.donors.some((d) => d.donor_id === Number(input.donor_id))) {
    errors.donor_id = 'Select a valid donor (FK constraint).';
  }
  if (!db.bloodBanks.some((b) => b.bank_id === Number(input.bank_id))) {
    errors.bank_id = 'Select a valid blood bank (FK constraint).';
  }
  if (!DATE_RE.test(String(input.appointment_date ?? ''))) {
    errors.appointment_date = 'Valid appointment date is required.';
  }
  if (!TIME_RE.test(String(input.appointment_time ?? ''))) {
    errors.appointment_time = 'Valid appointment time (HH:MM or HH:MM:SS) is required.';
  }
  if (isBlank(input.purpose)) errors.purpose = 'Purpose is required.';
  else if (String(input.purpose).length > 100) errors.purpose = 'Max 100 characters.';
  if (isBlank(input.appointment_status)) errors.appointment_status = 'Status is required.';
  else if (!APPOINTMENT_STATUSES.includes(input.appointment_status as (typeof APPOINTMENT_STATUSES)[number]) && String(input.appointment_status).length > 30) {
    errors.appointment_status = 'Max 30 characters.';
  }
  if (input.remarks && String(input.remarks).length > 255) {
    errors.remarks = 'Remarks cannot exceed 255 characters.';
  }
  return errors;
}
