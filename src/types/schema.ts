export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const COMPONENT_TYPES = ['Whole Blood', 'Plasma', 'Platelets', 'Red Blood Cells'] as const;
export type ComponentType = (typeof COMPONENT_TYPES)[number];

export const DONATION_STATUSES = ['pending', 'done'] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export const REQUEST_PRIORITIES = ['High', 'Low'] as const;
export type RequestPriority = (typeof REQUEST_PRIORITIES)[number];

export const REQUEST_STATUSES = ['Pending', 'Done'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const TRANSACTION_TYPES = ['Donation', 'Issue', 'Transfer', 'Return', 'Discard'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_STATUSES = ['Pending', 'Completed'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const STAFF_GENDERS = ['Male', 'Female', 'Other'] as const;
export type StaffGender = (typeof STAFF_GENDERS)[number];

export const TEST_RESULTS = ['Negative', 'Positive', 'Inconclusive'] as const;
export type TestResult = (typeof TEST_RESULTS)[number];

export const APPOINTMENT_STATUSES = ['Scheduled', 'Completed', 'Cancelled'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export interface Donor {
  donor_id: number;
  name: string;
  age: number;
  blood_group: string;
  phone: string;
  city: string;
  email: string;
}

export interface Hospital {
  hospital_id: number;
  /** Mapped from SQL `Address` column; SQL lacks a `hospital_name` column */
  address: string;
  city: string;
  phone: string;
  register_number: number;
  /** Mapped from SQL `contact_persson` column */
  contact_person: string;
}

export interface Recipient {
  recipient_id: number;
  hospital_id: number;
  name: string;
  age: number;
  blood_group: string;
  phone: string;
  city: string;
  gender: string;
}

export interface BloodBank {
  bank_id: number;
  bank_name: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
}

export interface BloodStock {
  stock_id: number;
  bank_id: number;
  blood_group: string;
  component_type: string;
  units_available: number;
  collection_date: string;
  expiry_date: string;
}

export interface BloodDonation {
  donation_id: number;
  donor_id: number;
  bank_id: number;
  donation_date: string;
  blood_group: string;
  quantity: number;
  hemoglobin_level: number;
  donation_status: DonationStatus;
}

export interface BloodRequest {
  request_id: number;
  recipient_id: number;
  hospital_id: number;
  blood_group: BloodGroup;
  request_date: string;
  priority: RequestPriority;
  request_status: RequestStatus;
}

export interface BloodTransaction {
  transaction_id: number;
  request_id: number;
  stock_id: number;
  transaction_date: string;
  units_issued: number;
  transaction_type: TransactionType;
  status: TransactionStatus;
}

export interface Doctor {
  doctor_id: number;
  doctor_name: string;
  /** Mapped from SQL `specilization` column */
  specialization: string;
  hospital_id: number;
  phone: string;
  email: string;
  experience: number;
  licence_number: string;
}

export interface Staff {
  staff_id: number;
  staff_name: string;
  gender: StaffGender;
  phone: string;
  email: string;
  address: string;
  role: string;
  salary: number;
}

export interface BloodTest {
  test_id: number;
  donation_id: number;
  donor_id: number;
  blood_group: string;
  HIV_result: string;
  Hepatitis_result: string;
  malaria_result: string;
  test_date: string;
}

export interface Appointment {
  appointment_id: number;
  donor_id: number;
  bank_id: number;
  appointment_date: string;
  appointment_time: string;
  purpose: string;
  appointment_status: string;
  remarks: string | null;
}

export type SectionId =
  | 'overview'
  | 'donors'
  | 'recipients'
  | 'hospitals'
  | 'blood-banks'
  | 'blood-stock'
  | 'donations'
  | 'requests'
  | 'transactions'
  | 'doctors'
  | 'staff'
  | 'blood-tests'
  | 'appointments';

export interface EntityDatabase {
  donors: Donor[];
  hospitals: Hospital[];
  recipients: Recipient[];
  bloodBanks: BloodBank[];
  bloodStock: BloodStock[];
  donations: BloodDonation[];
  requests: BloodRequest[];
  transactions: BloodTransaction[];
  doctors: Doctor[];
  staff: Staff[];
  bloodTests: BloodTest[];
  appointments: Appointment[];
}
