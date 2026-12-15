import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { isSeedModeEnabled, SEED_CONFIG } from '../config/seed';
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
import { apiClient } from './apiClient';
import { mockBloodBankService } from './mockBloodBankService';

export type ApiMode = 'mock' | 'http';

export interface ServiceConfig {
  mode: ApiMode;
  seedEnabled: boolean;
  baseUrl: string;
  sourceLabel: string;
  simulateError: boolean;
}

class BloodBankService {
  public get simulateError(): boolean {
    return mockBloodBankService.simulateError;
  }

  public set simulateError(value: boolean) {
    mockBloodBankService.simulateError = value;
  }

  public getConfig(): ServiceConfig {
    const seedEnabled = isSeedModeEnabled();
    return {
      mode: seedEnabled ? 'mock' : 'http',
      seedEnabled,
      baseUrl: seedEnabled ? '/api (seed mock adapter)' : API_CONFIG.baseUrl || '(unconfigured)',
      sourceLabel: seedEnabled ? SEED_CONFIG.sourceLabel : SEED_CONFIG.liveLabel,
      simulateError: mockBloodBankService.simulateError,
    };
  }

  private saveEntity<T>(
    endpoint: { base: string; byId: (id: number) => string },
    payload: T,
    id: number | undefined,
    isEdit: boolean,
  ): Promise<T> {
    if (isEdit && id !== undefined) {
      return apiClient.put<T>(endpoint.byId(id), payload);
    }
    return apiClient.post<T>(endpoint.base, payload);
  }

  public async resetDemoData(): Promise<EntityDatabase> {
    if (!isSeedModeEnabled()) {
      return this.getSnapshot();
    }
    return mockBloodBankService.resetDemoData();
  }

  public async getSnapshot(): Promise<EntityDatabase> {
    if (isSeedModeEnabled()) {
      return mockBloodBankService.getSnapshot();
    }

    const [
      donors,
      hospitals,
      recipients,
      bloodBanks,
      bloodStock,
      donations,
      requests,
      transactions,
      doctors,
      staff,
      bloodTests,
      appointments,
    ] = await Promise.all([
      apiClient.get<Donor[]>(API_ENDPOINTS.donors.base),
      apiClient.get<Hospital[]>(API_ENDPOINTS.hospitals.base),
      apiClient.get<Recipient[]>(API_ENDPOINTS.recipients.base),
      apiClient.get<BloodBank[]>(API_ENDPOINTS.bloodBanks.base),
      apiClient.get<BloodStock[]>(API_ENDPOINTS.bloodStock.base),
      apiClient.get<BloodDonation[]>(API_ENDPOINTS.donations.base),
      apiClient.get<BloodRequest[]>(API_ENDPOINTS.bloodRequests.base),
      apiClient.get<BloodTransaction[]>(API_ENDPOINTS.transactions.base),
      apiClient.get<Doctor[]>(API_ENDPOINTS.doctors.base),
      apiClient.get<Staff[]>(API_ENDPOINTS.staff.base),
      apiClient.get<BloodTest[]>(API_ENDPOINTS.bloodTests.base),
      apiClient.get<Appointment[]>(API_ENDPOINTS.appointments.base),
    ]);

    return {
      donors: donors ?? [],
      hospitals: hospitals ?? [],
      recipients: recipients ?? [],
      bloodBanks: bloodBanks ?? [],
      bloodStock: bloodStock ?? [],
      donations: donations ?? [],
      requests: requests ?? [],
      transactions: transactions ?? [],
      doctors: doctors ?? [],
      staff: staff ?? [],
      bloodTests: bloodTests ?? [],
      appointments: appointments ?? [],
    };
  }

  public async getDonorsByBloodGroup(bloodGroup: string): Promise<Donor[]> {
    if (isSeedModeEnabled()) {
      return mockBloodBankService.getDonorsByBloodGroup(bloodGroup);
    }
    return apiClient.get<Donor[]>(`${API_ENDPOINTS.donors.base}?blood_group=${encodeURIComponent(bloodGroup)}`);
  }

  public async getDonationsByDonor(donorId: number): Promise<BloodDonation[]> {
    if (isSeedModeEnabled()) {
      return mockBloodBankService.getDonationsByDonor(donorId);
    }
    return apiClient.get<BloodDonation[]>(`${API_ENDPOINTS.donations.base}?donor_id=${donorId}`);
  }

  public async getRecipientsByHospital(hospitalId: number): Promise<Recipient[]> {
    if (isSeedModeEnabled()) {
      return mockBloodBankService.getRecipientsByHospital(hospitalId);
    }
    return apiClient.get<Recipient[]>(`${API_ENDPOINTS.recipients.base}?hospital_id=${hospitalId}`);
  }

  public async getAvailableStockByBank(bankId: number): Promise<BloodStock[]> {
    if (isSeedModeEnabled()) {
      return mockBloodBankService.getAvailableStockByBank(bankId);
    }
    return apiClient.get<BloodStock[]>(`${API_ENDPOINTS.bloodStock.base}?bank_id=${bankId}`);
  }

  public async getBloodRequestsFiltered(filters: {
    status?: string;
    priority?: string;
    bloodGroup?: string;
  }): Promise<BloodRequest[]> {
    if (isSeedModeEnabled()) {
      return mockBloodBankService.getBloodRequestsFiltered(filters);
    }
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.priority) params.set('priority', filters.priority);
    if (filters.bloodGroup) params.set('blood_group', filters.bloodGroup);
    return apiClient.get<BloodRequest[]>(`${API_ENDPOINTS.bloodRequests.base}?${params.toString()}`);
  }

  public saveDonor(payload: Donor, isEdit: boolean): Promise<Donor> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveDonor(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.donors, payload, payload.donor_id, isEdit);
  }

  public deleteDonor(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteDonor(id);
    return apiClient.delete(API_ENDPOINTS.donors.byId(id));
  }

  public saveHospital(payload: Hospital, isEdit: boolean): Promise<Hospital> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveHospital(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.hospitals, payload, payload.hospital_id, isEdit);
  }

  public deleteHospital(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteHospital(id);
    return apiClient.delete(API_ENDPOINTS.hospitals.byId(id));
  }

  public saveRecipient(payload: Recipient, isEdit: boolean): Promise<Recipient> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveRecipient(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.recipients, payload, payload.recipient_id, isEdit);
  }

  public deleteRecipient(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteRecipient(id);
    return apiClient.delete(API_ENDPOINTS.recipients.byId(id));
  }

  public saveBloodBank(
    payload: Omit<BloodBank, 'bank_id'> & { bank_id?: number },
    isEdit: boolean,
  ): Promise<BloodBank> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveBloodBank(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.bloodBanks, payload as BloodBank, payload.bank_id, isEdit);
  }

  public deleteBloodBank(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteBloodBank(id);
    return apiClient.delete(API_ENDPOINTS.bloodBanks.byId(id));
  }

  public saveBloodStock(
    payload: Omit<BloodStock, 'stock_id'> & { stock_id?: number },
    isEdit: boolean,
  ): Promise<BloodStock> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveBloodStock(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.bloodStock, payload as BloodStock, payload.stock_id, isEdit);
  }

  public deleteBloodStock(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteBloodStock(id);
    return apiClient.delete(API_ENDPOINTS.bloodStock.byId(id));
  }

  public saveDonation(
    payload: Omit<BloodDonation, 'donation_id'> & { donation_id?: number },
    isEdit: boolean,
  ): Promise<BloodDonation> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveDonation(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.donations, payload as BloodDonation, payload.donation_id, isEdit);
  }

  public deleteDonation(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteDonation(id);
    return apiClient.delete(API_ENDPOINTS.donations.byId(id));
  }

  public saveRequest(
    payload: Omit<BloodRequest, 'request_id'> & { request_id?: number },
    isEdit: boolean,
  ): Promise<BloodRequest> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveRequest(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.bloodRequests, payload as BloodRequest, payload.request_id, isEdit);
  }

  public deleteRequest(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteRequest(id);
    return apiClient.delete(API_ENDPOINTS.bloodRequests.byId(id));
  }

  public saveTransaction(
    payload: Omit<BloodTransaction, 'transaction_id'> & { transaction_id?: number },
    isEdit: boolean,
  ): Promise<BloodTransaction> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveTransaction(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.transactions, payload as BloodTransaction, payload.transaction_id, isEdit);
  }

  public deleteTransaction(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteTransaction(id);
    return apiClient.delete(API_ENDPOINTS.transactions.byId(id));
  }

  public saveDoctor(
    payload: Omit<Doctor, 'doctor_id'> & { doctor_id?: number },
    isEdit: boolean,
  ): Promise<Doctor> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveDoctor(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.doctors, payload as Doctor, payload.doctor_id, isEdit);
  }

  public deleteDoctor(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteDoctor(id);
    return apiClient.delete(API_ENDPOINTS.doctors.byId(id));
  }

  public saveStaff(
    payload: Omit<Staff, 'staff_id'> & { staff_id?: number },
    isEdit: boolean,
  ): Promise<Staff> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveStaff(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.staff, payload as Staff, payload.staff_id, isEdit);
  }

  public deleteStaff(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteStaff(id);
    return apiClient.delete(API_ENDPOINTS.staff.byId(id));
  }

  public saveBloodTest(
    payload: Omit<BloodTest, 'test_id'> & { test_id?: number },
    isEdit: boolean,
  ): Promise<BloodTest> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveBloodTest(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.bloodTests, payload as BloodTest, payload.test_id, isEdit);
  }

  public deleteBloodTest(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteBloodTest(id);
    return apiClient.delete(API_ENDPOINTS.bloodTests.byId(id));
  }

  public saveAppointment(
    payload: Omit<Appointment, 'appointment_id'> & { appointment_id?: number },
    isEdit: boolean,
  ): Promise<Appointment> {
    if (isSeedModeEnabled()) return mockBloodBankService.saveAppointment(payload, isEdit);
    return this.saveEntity(API_ENDPOINTS.appointments, payload as Appointment, payload.appointment_id, isEdit);
  }

  public deleteAppointment(id: number): Promise<void> {
    if (isSeedModeEnabled()) return mockBloodBankService.deleteAppointment(id);
    return apiClient.delete(API_ENDPOINTS.appointments.byId(id));
  }
}

export const bloodBankService = new BloodBankService();
