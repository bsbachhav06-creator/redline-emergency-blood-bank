import { ENV } from './env';

/**
 * Centralized Seed / Mock Data Mode configuration.
 * Controlled via VITE_ENABLE_SEED_DATA=true|false in environment variables.
 */
export const SEED_CONFIG = {
  enabled: ENV.enableSeedData,
  storageKey: 'bbms_mock_mysql_seed_v1',
  sourceLabel: 'Seed Data Mode (Local Sample)',
  liveLabel: ENV.apiBaseUrl ? `Live API (${ENV.apiBaseUrl})` : 'Live API (Not Configured)',
} as const;

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'Administrator' | 'Coordinator';
  facility: string;
}

/**
 * Demo accounts used strictly when VITE_ENABLE_SEED_DATA=true.
 * Never active when seed mode is disabled.
 */
export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    id: 'usr-admin-1',
    name: 'Dr. Kavya Menon',
    email: 'admin@redline-emergency.org',
    password: 'Redline@2026',
    role: 'Administrator',
    facility: 'Central Blood Bank Operations',
  },
  {
    id: 'usr-coord-2',
    name: 'Rohan Deshmukh',
    email: 'operator@redline-emergency.org',
    password: 'Operator@2026',
    role: 'Coordinator',
    facility: 'Mumbai Dispatch Desk',
  },
] as const;

export function isSeedModeEnabled(): boolean {
  return SEED_CONFIG.enabled;
}
