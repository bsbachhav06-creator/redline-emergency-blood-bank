import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiClient } from '../services/apiClient';
import {
  authService,
  type AuthSession,
  type AuthUser,
  type LoginCredentials,
  type RegisterPayload,
} from '../services/authService';

interface AuthContextValue {
  user: AuthUser | null;
  session: AuthSession | null;
  isAuthenticated: boolean;
  checkingSession: boolean;
  sessionNotice: string | null;
  justLoggedOut: boolean;
  clearSessionNotice: () => void;
  login: (credentials: LoginCredentials) => Promise<AuthSession>;
  loginWithGoogle: (idToken: string) => Promise<AuthSession>;
  register: (payload: RegisterPayload) => Promise<AuthSession>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readInitialAuthState(): { session: AuthSession | null; notice: string | null } {
  const existing = authService.getSession();
  if (existing && authService.isSessionExpired(existing)) {
    authService.clearSession();
    return {
      session: null,
      notice: 'Your previous session expired. Please sign in again.',
    };
  }
  return { session: existing, notice: null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialState] = useState(readInitialAuthState);
  const [session, setSession] = useState<AuthSession | null>(initialState.session);
  const [checkingSession, setCheckingSession] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(initialState.notice);
  const [justLoggedOut, setJustLoggedOut] = useState(false);

  useEffect(() => {
    apiClient.setUnauthorizedHandler((reason) => {
      authService.clearSession();
      setSession(null);
      setSessionNotice(
        reason === 'expired'
          ? 'Your session expired. Please sign in again.'
          : 'Your session is no longer valid or unauthorized (401). Please sign in again.',
      );
    });
    return () => apiClient.setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (!session) return;
    const remainingMs = session.expiresAt - Date.now();
    if (remainingMs <= 0) {
      authService.clearSession();
      setSession(null);
      setSessionNotice('Your session expired. Please sign in again.');
      return;
    }
    const timer = window.setTimeout(() => {
      authService.clearSession();
      setSession(null);
      setSessionNotice('Your session expired. Please sign in again.');
    }, Math.min(remainingMs, 2147483647));

    return () => window.clearTimeout(timer);
  }, [session]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setCheckingSession(true);
    try {
      const nextSession = await authService.login(credentials);
      setSession(nextSession);
      setSessionNotice(null);
      setJustLoggedOut(false);
      return nextSession;
    } finally {
      setCheckingSession(false);
    }
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string) => {
    setCheckingSession(true);
    try {
      const nextSession = await authService.loginWithGoogle(idToken);
      setSession(nextSession);
      setSessionNotice(null);
      setJustLoggedOut(false);
      return nextSession;
    } finally {
      setCheckingSession(false);
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    setCheckingSession(true);
    try {
      const nextSession = await authService.register(payload);
      setSession(nextSession);
      setSessionNotice(null);
      setJustLoggedOut(false);
      return nextSession;
    } finally {
      setCheckingSession(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
    setSessionNotice(null);
    setJustLoggedOut(true);
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
    setJustLoggedOut(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      isAuthenticated: Boolean(session && !authService.isSessionExpired(session)),
      checkingSession,
      sessionNotice,
      justLoggedOut,
      clearSessionNotice,
      login,
      loginWithGoogle,
      register,
      logout,
    }),
    [session, checkingSession, sessionNotice, justLoggedOut, clearSessionNotice, login, loginWithGoogle, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
