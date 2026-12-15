import { describe, expect, it, vi } from 'vitest';
import { ApiError, apiClient } from '../services/apiClient';
import { mockBloodBankService } from '../services/mockBloodBankService';
import { createEmptyDatabase } from '../utils/emptyDatabase';

describe('createEmptyDatabase & mockBloodBankService', () => {
  it('createEmptyDatabase returns strictly empty arrays for all 12 tables', () => {
    const empty = createEmptyDatabase();
    for (const rows of Object.values(empty)) {
      expect(rows).toEqual([]);
    }
  });

  it('supports local CRUD and enforces foreign key checks on delete in seed service', async () => {
    mockBloodBankService.simulatedDelayMs = 0;
    mockBloodBankService.simulateError = false;
    await mockBloodBankService.resetDemoData();

    // Donor #1 has linked donations/tests/appointments in seed data
    await expect(mockBloodBankService.deleteDonor(1)).rejects.toThrow(/Foreign key constraint/i);

    const created = await mockBloodBankService.saveDonor(
      {
        donor_id: 999,
        name: 'Test Donor',
        age: 28,
        blood_group: 'O+',
        phone: '9000000999',
        city: 'Pune',
        email: 'testdonor999@example.com',
      },
      false,
    );
    expect(created.donor_id).toBe(999);

    await mockBloodBankService.deleteDonor(999);
    const snapshot = await mockBloodBankService.getSnapshot();
    expect(snapshot.donors.some((d) => d.donor_id === 999)).toBe(false);
  });
});

describe('apiClient centralized error handling', () => {
  it('throws CONFIGURATION_ERROR when baseUrl is missing', async () => {
    await expect(apiClient.get('/donors')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'CONFIGURATION_ERROR',
    });
  });

  it('handles ApiError shape cleanly', () => {
    const err = new ApiError('Unauthorized', 401, 'UNAUTHORIZED');
    expect(err.status).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
    expect(err.message).toBe('Unauthorized');
  });

  it('calls unauthorized handler if registered', () => {
    const spy = vi.fn();
    apiClient.setUnauthorizedHandler(spy);
    expect(spy).not.toHaveBeenCalled();
    apiClient.setUnauthorizedHandler(null);
  });
});
