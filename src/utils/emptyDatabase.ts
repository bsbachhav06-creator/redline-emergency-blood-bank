import type { EntityDatabase } from '../types/schema';

export function createEmptyDatabase(): EntityDatabase {
  return {
    donors: [],
    hospitals: [],
    recipients: [],
    bloodBanks: [],
    bloodStock: [],
    donations: [],
    requests: [],
    transactions: [],
    doctors: [],
    staff: [],
    bloodTests: [],
    appointments: [],
  };
}
