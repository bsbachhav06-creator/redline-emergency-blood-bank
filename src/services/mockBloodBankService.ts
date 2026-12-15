import { SEED_CONFIG } from '../config/seed';
import { createSeedDatabase } from '../data/mockDatabase';
import type {
  Appointment,
  BloodBank,
  BloodDonation,
  BloodRequest,
  BloodStock,
  BloodTest,
  BloodTransaction,
  Doctor,
  Donor,
  EntityDatabase,
  Hospital,
  Recipient,
  Staff,
} from '../types/schema';

/**
 * Isolated Mock / Seed Data Service (Mode A).
 * Persists demo state in localStorage so CRUD operations can be previewed locally
 * without touching UI components or requiring a running backend.
 */
class MockBloodBankService {
  private db: EntityDatabase | null = null;
  public simulateError = false;
  public simulatedDelayMs = 160;

  private ensureDb(): EntityDatabase {
    if (this.db) return this.db;
    try {
      const raw = window.localStorage.getItem(SEED_CONFIG.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as EntityDatabase;
        if (parsed && Array.isArray(parsed.donors) && Array.isArray(parsed.bloodStock)) {
          this.db = parsed;
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh seed if storage is unavailable
    }
    const seed = createSeedDatabase();
    this.persist(seed);
    return seed;
  }

  private persist(next: EntityDatabase): void {
    this.db = next;
    try {
      window.localStorage.setItem(SEED_CONFIG.storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  private async simulateNetwork(): Promise<void> {
    if (this.simulatedDelayMs > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, this.simulatedDelayMs));
    }
    if (this.simulateError) {
      throw new Error(
        'Simulated API error: Unable to reach backend service. Disable "Error Mode" or retry.',
      );
    }
  }

  private nextAutoId<T>(items: T[], selector: (item: T) => number): number {
    return items.reduce((max, item) => Math.max(max, selector(item)), 0) + 1;
  }

  private upsertById<T>(
    list: T[],
    record: T,
    getId: (item: T) => number,
    isEdit: boolean,
  ): T[] {
    const id = getId(record);
    if (isEdit) {
      return list.map((item) => (getId(item) === id ? record : item));
    }
    return [...list, record];
  }

  public async resetDemoData(): Promise<EntityDatabase> {
    await this.simulateNetwork();
    const fresh = createSeedDatabase();
    this.persist(fresh);
    return structuredClone(fresh);
  }

  public async getSnapshot(): Promise<EntityDatabase> {
    await this.simulateNetwork();
    return structuredClone(this.ensureDb());
  }

  public async getDonorsByBloodGroup(bloodGroup: string): Promise<Donor[]> {
    await this.simulateNetwork();
    return this.ensureDb().donors.filter((d) => d.blood_group === bloodGroup);
  }

  public async getDonationsByDonor(donorId: number): Promise<BloodDonation[]> {
    await this.simulateNetwork();
    return this.ensureDb().donations.filter((d) => d.donor_id === donorId);
  }

  public async getRecipientsByHospital(hospitalId: number): Promise<Recipient[]> {
    await this.simulateNetwork();
    return this.ensureDb().recipients.filter((r) => r.hospital_id === hospitalId);
  }

  public async getAvailableStockByBank(bankId: number): Promise<BloodStock[]> {
    await this.simulateNetwork();
    return this.ensureDb().bloodStock.filter((s) => s.bank_id === bankId);
  }

  public async getBloodRequestsFiltered(filters: {
    status?: string;
    priority?: string;
    bloodGroup?: string;
  }): Promise<BloodRequest[]> {
    await this.simulateNetwork();
    return this.ensureDb().requests.filter((r) => {
      if (filters.status && r.request_status !== filters.status) return false;
      if (filters.priority && r.priority !== filters.priority) return false;
      if (filters.bloodGroup && r.blood_group !== filters.bloodGroup) return false;
      return true;
    });
  }

  public async saveDonor(payload: Donor, isEdit: boolean): Promise<Donor> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.donors = this.upsertById(next.donors, payload, (d) => d.donor_id, isEdit);
    this.persist(next);
    return payload;
  }

  public async deleteDonor(id: number): Promise<void> {
    await this.simulateNetwork();
    const db = this.ensureDb();
    const hasDeps =
      db.donations.some((d) => d.donor_id === id) ||
      db.bloodTests.some((t) => t.donor_id === id) ||
      db.appointments.some((a) => a.donor_id === id);
    if (hasDeps) {
      throw new Error(
        `Foreign key constraint: Donor #${id} has linked donations, blood tests, or appointments. Remove dependent records first.`,
      );
    }
    const next = structuredClone(db);
    next.donors = next.donors.filter((d) => d.donor_id !== id);
    this.persist(next);
  }

  public async saveHospital(payload: Hospital, isEdit: boolean): Promise<Hospital> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.hospitals = this.upsertById(next.hospitals, payload, (h) => h.hospital_id, isEdit);
    this.persist(next);
    return payload;
  }

  public async deleteHospital(id: number): Promise<void> {
    await this.simulateNetwork();
    const db = this.ensureDb();
    const hasDeps =
      db.recipients.some((r) => r.hospital_id === id) ||
      db.doctors.some((d) => d.hospital_id === id) ||
      db.requests.some((r) => r.hospital_id === id);
    if (hasDeps) {
      throw new Error(
        `Foreign key constraint: Hospital #${id} is referenced by recipients, doctors, or blood requests.`,
      );
    }
    const next = structuredClone(db);
    next.hospitals = next.hospitals.filter((h) => h.hospital_id !== id);
    this.persist(next);
  }

  public async saveRecipient(payload: Recipient, isEdit: boolean): Promise<Recipient> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.recipients = this.upsertById(next.recipients, payload, (r) => r.recipient_id, isEdit);
    this.persist(next);
    return payload;
  }

  public async deleteRecipient(id: number): Promise<void> {
    await this.simulateNetwork();
    const db = this.ensureDb();
    if (db.requests.some((r) => r.recipient_id === id)) {
      throw new Error(`Foreign key constraint: Recipient #${id} has linked blood requests.`);
    }
    const next = structuredClone(db);
    next.recipients = next.recipients.filter((r) => r.recipient_id !== id);
    this.persist(next);
  }

  public async saveBloodBank(
    payload: Omit<BloodBank, 'bank_id'> & { bank_id?: number },
    isEdit: boolean,
  ): Promise<BloodBank> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: BloodBank = {
      ...payload,
      bank_id: isEdit && payload.bank_id ? payload.bank_id : this.nextAutoId(next.bloodBanks, (b) => b.bank_id),
    };
    next.bloodBanks = this.upsertById(next.bloodBanks, record, (b) => b.bank_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteBloodBank(id: number): Promise<void> {
    await this.simulateNetwork();
    const db = this.ensureDb();
    const hasDeps =
      db.bloodStock.some((s) => s.bank_id === id) ||
      db.donations.some((d) => d.bank_id === id) ||
      db.appointments.some((a) => a.bank_id === id);
    if (hasDeps) {
      throw new Error(
        `Foreign key constraint: Blood Bank #${id} has linked stock, donations, or appointments.`,
      );
    }
    const next = structuredClone(db);
    next.bloodBanks = next.bloodBanks.filter((b) => b.bank_id !== id);
    this.persist(next);
  }

  public async saveBloodStock(
    payload: Omit<BloodStock, 'stock_id'> & { stock_id?: number },
    isEdit: boolean,
  ): Promise<BloodStock> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: BloodStock = {
      ...payload,
      stock_id: isEdit && payload.stock_id ? payload.stock_id : this.nextAutoId(next.bloodStock, (s) => s.stock_id),
    };
    next.bloodStock = this.upsertById(next.bloodStock, record, (s) => s.stock_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteBloodStock(id: number): Promise<void> {
    await this.simulateNetwork();
    const db = this.ensureDb();
    if (db.transactions.some((t) => t.stock_id === id)) {
      throw new Error(`Foreign key constraint: Stock #${id} is referenced by blood transactions.`);
    }
    const next = structuredClone(db);
    next.bloodStock = next.bloodStock.filter((s) => s.stock_id !== id);
    this.persist(next);
  }

  public async saveDonation(
    payload: Omit<BloodDonation, 'donation_id'> & { donation_id?: number },
    isEdit: boolean,
  ): Promise<BloodDonation> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: BloodDonation = {
      ...payload,
      donation_id:
        isEdit && payload.donation_id ? payload.donation_id : this.nextAutoId(next.donations, (d) => d.donation_id),
    };
    next.donations = this.upsertById(next.donations, record, (d) => d.donation_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteDonation(id: number): Promise<void> {
    await this.simulateNetwork();
    const db = this.ensureDb();
    if (db.bloodTests.some((t) => t.donation_id === id)) {
      throw new Error(`Foreign key constraint: Donation #${id} has linked blood test records.`);
    }
    const next = structuredClone(db);
    next.donations = next.donations.filter((d) => d.donation_id !== id);
    this.persist(next);
  }

  public async saveRequest(
    payload: Omit<BloodRequest, 'request_id'> & { request_id?: number },
    isEdit: boolean,
  ): Promise<BloodRequest> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: BloodRequest = {
      ...payload,
      request_id:
        isEdit && payload.request_id ? payload.request_id : this.nextAutoId(next.requests, (r) => r.request_id),
    };
    next.requests = this.upsertById(next.requests, record, (r) => r.request_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteRequest(id: number): Promise<void> {
    await this.simulateNetwork();
    const db = this.ensureDb();
    if (db.transactions.some((t) => t.request_id === id)) {
      throw new Error(`Foreign key constraint: Request #${id} has linked blood transactions.`);
    }
    const next = structuredClone(db);
    next.requests = next.requests.filter((r) => r.request_id !== id);
    this.persist(next);
  }

  public async saveTransaction(
    payload: Omit<BloodTransaction, 'transaction_id'> & { transaction_id?: number },
    isEdit: boolean,
  ): Promise<BloodTransaction> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: BloodTransaction = {
      ...payload,
      transaction_id:
        isEdit && payload.transaction_id
          ? payload.transaction_id
          : this.nextAutoId(next.transactions, (t) => t.transaction_id),
    };
    next.transactions = this.upsertById(next.transactions, record, (t) => t.transaction_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteTransaction(id: number): Promise<void> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.transactions = next.transactions.filter((t) => t.transaction_id !== id);
    this.persist(next);
  }

  public async saveDoctor(
    payload: Omit<Doctor, 'doctor_id'> & { doctor_id?: number },
    isEdit: boolean,
  ): Promise<Doctor> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: Doctor = {
      ...payload,
      doctor_id: isEdit && payload.doctor_id ? payload.doctor_id : this.nextAutoId(next.doctors, (d) => d.doctor_id),
    };
    next.doctors = this.upsertById(next.doctors, record, (d) => d.doctor_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteDoctor(id: number): Promise<void> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.doctors = next.doctors.filter((d) => d.doctor_id !== id);
    this.persist(next);
  }

  public async saveStaff(
    payload: Omit<Staff, 'staff_id'> & { staff_id?: number },
    isEdit: boolean,
  ): Promise<Staff> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: Staff = {
      ...payload,
      staff_id: isEdit && payload.staff_id ? payload.staff_id : this.nextAutoId(next.staff, (s) => s.staff_id),
    };
    next.staff = this.upsertById(next.staff, record, (s) => s.staff_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteStaff(id: number): Promise<void> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.staff = next.staff.filter((s) => s.staff_id !== id);
    this.persist(next);
  }

  public async saveBloodTest(
    payload: Omit<BloodTest, 'test_id'> & { test_id?: number },
    isEdit: boolean,
  ): Promise<BloodTest> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: BloodTest = {
      ...payload,
      test_id: isEdit && payload.test_id ? payload.test_id : this.nextAutoId(next.bloodTests, (t) => t.test_id),
    };
    next.bloodTests = this.upsertById(next.bloodTests, record, (t) => t.test_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteBloodTest(id: number): Promise<void> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.bloodTests = next.bloodTests.filter((t) => t.test_id !== id);
    this.persist(next);
  }

  public async saveAppointment(
    payload: Omit<Appointment, 'appointment_id'> & { appointment_id?: number },
    isEdit: boolean,
  ): Promise<Appointment> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    const record: Appointment = {
      ...payload,
      appointment_id:
        isEdit && payload.appointment_id
          ? payload.appointment_id
          : this.nextAutoId(next.appointments, (a) => a.appointment_id),
    };
    next.appointments = this.upsertById(next.appointments, record, (a) => a.appointment_id, isEdit);
    this.persist(next);
    return record;
  }

  public async deleteAppointment(id: number): Promise<void> {
    await this.simulateNetwork();
    const next = structuredClone(this.ensureDb());
    next.appointments = next.appointments.filter((a) => a.appointment_id !== id);
    this.persist(next);
  }
}

export const mockBloodBankService = new MockBloodBankService();
