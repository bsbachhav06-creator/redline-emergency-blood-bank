/**
 * Centralized frontend environment variable configuration.
 * Only public Vite-prefixed (VITE_*) variables are read here.
 * Never store database passwords, private keys, or server secrets in VITE_* variables.
 */

function parseBooleanFlag(raw: string | undefined): boolean | undefined {
  if (raw === undefined) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return undefined;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';
const normalizedBaseUrl = rawBaseUrl.replace(/\/+$/, '');
const rawSeedFlag = parseBooleanFlag(import.meta.env.VITE_ENABLE_SEED_DATA as string | undefined);

export const ENV = {
  appName: (import.meta.env.VITE_APP_NAME as string | undefined)?.trim() || 'Redline Emergency',
  apiBaseUrl: normalizedBaseUrl,
  apiTimeoutMs: parsePositiveInt(import.meta.env.VITE_API_TIMEOUT_MS as string | undefined, 15000),
  googleClientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '',
  /**
   * Seed mode resolution:
   * - If VITE_ENABLE_SEED_DATA is explicitly set ('true' or 'false'), obey it strictly.
   * - Otherwise, disable seed data if VITE_API_BASE_URL is provided; enable seed data when no backend URL is configured.
   */
  enableSeedData: rawSeedFlag !== undefined ? rawSeedFlag : normalizedBaseUrl.length === 0,
  isProd: Boolean(import.meta.env.PROD),
} as const;
