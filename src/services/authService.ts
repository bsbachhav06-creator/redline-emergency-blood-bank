import { API_ENDPOINTS } from '../config/api';
import { DEMO_ACCOUNTS, isSeedModeEnabled } from '../config/seed';
import { apiClient, ApiError } from './apiClient';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  facility?: string;
}

export interface AuthSession {
  token: string;
  expiresAt: number;
  user: AuthUser;
  mode: 'seed' | 'live';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: 'Administrator' | 'Coordinator';
  facility: string;
}

interface StoredSeedUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'Administrator' | 'Coordinator';
  facility: string;
}

interface LoginApiResponse {
  token: string;
  expiresInSeconds?: number;
  expiresAt?: number;
  user: AuthUser;
}

const AUTH_STORAGE_KEY = 'redline_bbms_session_v1';
const SEED_USERS_KEY = 'redline_bbms_seed_users_v1';
const DEFAULT_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

let memorySession: AuthSession | null = null;

function readStoredSession(): AuthSession | null {
  if (memorySession) return memorySession;
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || typeof parsed.token !== 'string' || typeof parsed.expiresAt !== 'number' || !parsed.user) {
      return null;
    }
    memorySession = parsed;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredSession(session: AuthSession | null): void {
  memorySession = session;
  try {
    if (session) {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

function readRegisteredSeedUsers(): StoredSeedUser[] {
  try {
    const raw = window.localStorage.getItem(SEED_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredSeedUser[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRegisteredSeedUsers(users: StoredSeedUser[]): void {
  try {
    window.localStorage.setItem(SEED_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

function createDemoToken(userId: string): string {
  const entropy = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `seed.${userId}.${entropy}`;
}

export const authService = {
  getSession(): AuthSession | null {
    const session = readStoredSession();
    if (!session) return null;
    const expectedMode = isSeedModeEnabled() ? 'seed' : 'live';
    if (session.mode !== expectedMode) {
      writeStoredSession(null);
      return null;
    }
    return session;
  },

  isSessionExpired(session: AuthSession | null = authService.getSession()): boolean {
    if (!session) return false;
    return Date.now() >= session.expiresAt;
  },

  getValidToken(): string | null {
    const session = this.getSession();
    if (!session || this.isSessionExpired(session)) {
      return null;
    }
    return session.token;
  },

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const email = credentials.email.trim().toLowerCase();
    const password = credentials.password;

    if (isSeedModeEnabled()) {
      await new Promise((resolve) => window.setTimeout(resolve, 220));
      const allSeedUsers = [...DEMO_ACCOUNTS, ...readRegisteredSeedUsers()];
      const matched = allSeedUsers.find(
        (acc) => acc.email.toLowerCase() === email && acc.password === password,
      );
      if (!matched) {
        throw new ApiError(
          'Invalid email or password. Use one of the listed Seed Mode accounts or register a new one.',
          401,
          'UNAUTHORIZED',
        );
      }
      const session: AuthSession = {
        token: createDemoToken(matched.id),
        expiresAt: Date.now() + DEFAULT_SESSION_TTL_MS,
        user: {
          id: matched.id,
          name: matched.name,
          email: matched.email,
          role: matched.role,
          facility: matched.facility,
        },
        mode: 'seed',
      };
      writeStoredSession(session);
      return session;
    }

    const response = await apiClient.post<LoginApiResponse>(
      API_ENDPOINTS.auth.login,
      { email, password },
      { skipAuth: true },
    );

    const expiresAt =
      typeof response.expiresAt === 'number'
        ? response.expiresAt
        : Date.now() + (response.expiresInSeconds ? response.expiresInSeconds * 1000 : DEFAULT_SESSION_TTL_MS);

    const session: AuthSession = {
      token: response.token,
      expiresAt,
      user: response.user,
      mode: 'live',
    };
    writeStoredSession(session);
    return session;
  },

  async loginWithGoogle(idToken: string): Promise<AuthSession> {
    const response = await apiClient.post<LoginApiResponse>(
      API_ENDPOINTS.auth.google,
      { id_token: idToken },
      { skipAuth: true },
    );

    const expiresAt =
      typeof response.expiresAt === 'number'
        ? response.expiresAt
        : Date.now() + (response.expiresInSeconds ? response.expiresInSeconds * 1000 : DEFAULT_SESSION_TTL_MS);

    const session: AuthSession = {
      token: response.token,
      expiresAt,
      user: response.user,
      mode: 'live',
    };
    writeStoredSession(session);
    return session;
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const email = payload.email.trim().toLowerCase();
    const name = payload.name.trim();
    const facility = payload.facility.trim();

    if (isSeedModeEnabled()) {
      await new Promise((resolve) => window.setTimeout(resolve, 240));
      const existingSeed = readRegisteredSeedUsers();
      const duplicate = [...DEMO_ACCOUNTS, ...existingSeed].some(
        (acc) => acc.email.toLowerCase() === email,
      );
      if (duplicate) {
        throw new ApiError(
          'An account with this email already exists. Please sign in instead.',
          409,
          'CONFLICT',
        );
      }

      const newUser: StoredSeedUser = {
        id: `usr-seed-${Date.now()}`,
        name,
        email,
        password: payload.password,
        role: payload.role,
        facility,
      };
      writeRegisteredSeedUsers([...existingSeed, newUser]);

      const session: AuthSession = {
        token: createDemoToken(newUser.id),
        expiresAt: Date.now() + DEFAULT_SESSION_TTL_MS,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          facility: newUser.facility,
        },
        mode: 'seed',
      };
      writeStoredSession(session);
      return session;
    }

    const response = await apiClient.post<LoginApiResponse>(
      API_ENDPOINTS.auth.register,
      { name, email, password: payload.password, role: payload.role, facility },
      { skipAuth: true },
    );

    const expiresAt =
      typeof response.expiresAt === 'number'
        ? response.expiresAt
        : Date.now() + (response.expiresInSeconds ? response.expiresInSeconds * 1000 : DEFAULT_SESSION_TTL_MS);

    const session: AuthSession = {
      token: response.token,
      expiresAt,
      user: response.user,
      mode: 'live',
    };
    writeStoredSession(session);
    return session;
  },

  async loginWithGoogle(idToken: string): Promise<AuthSession> {
    const response = await apiClient.post<LoginApiResponse>(
      API_ENDPOINTS.auth.google,
      { id_token: idToken },
      { skipAuth: true },
    );

    const expiresAt =
      typeof response.expiresAt === 'number'
        ? response.expiresAt
        : Date.now() + (response.expiresInSeconds ? response.expiresInSeconds * 1000 : DEFAULT_SESSION_TTL_MS);

    const session: AuthSession = {
      token: response.token,
      expiresAt,
      user: response.user,
      mode: 'live',
    };
    writeStoredSession(session);
    return session;
  },

  async verifyCurrentSession(): Promise<AuthUser | null> {
    const session = this.getSession();
    if (!session || this.isSessionExpired(session)) {
      return null;
    }
    if (isSeedModeEnabled()) {
      return session.user;
    }
    const user = await apiClient.get<AuthUser>(API_ENDPOINTS.auth.me);
    writeStoredSession({ ...session, user });
    return user;
  },

  async logout(): Promise<void> {
    const session = this.getSession();
    if (session && !isSeedModeEnabled()) {
      try {
        await apiClient.post(API_ENDPOINTS.auth.logout);
      } catch {
        // Always clear client session even if server logout call fails
      }
    }
    writeStoredSession(null);
  },

  clearSession(): void {
    writeStoredSession(null);
  },
};

apiClient.setTokenProvider(() => authService.getValidToken());
