import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Database,
  Droplets,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PulseBeacon, StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import { Plasma } from '../components/ui/Plasma';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { API_CONFIG } from '../config/api';
import { DEMO_ACCOUNTS, isSeedModeEnabled } from '../config/seed';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';

interface LocationState {
  from?: string;
  reason?: 'expired' | 'unauthorized' | 'signed_out';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, login, loginWithGoogle, sessionNotice, clearSessionNotice } = useAuth();
  const { theme } = useTheme();
  const seedEnabled = isSeedModeEnabled();

  const state = (location.state as LocationState | null) ?? null;
  const redirectTo = state?.from && state.from.startsWith('/app') ? state.from : '/app/overview';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const validate = (): boolean => {
    const next: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Email address is required.';
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      setShakeKey((k) => k + 1);
      return false;
    }
    return true;
  };

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setSubmitting(true);
    setSubmitError(null);
    clearSessionNotice();
    try {
      await login({ email: loginEmail, password: loginPassword });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setShakeKey((k) => k + 1);
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await performLogin(email, password);
  };

  const handleGoogleCredential = async (idToken: string) => {
    setSubmitting(true);
    setSubmitError(null);
    clearSessionNotice();
    try {
      await loginWithGoogle(idToken);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setShakeKey((k) => k + 1);
      setSubmitError(
        err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    await performLogin(demoEmail, demoPassword);
  };

  const isSignedOutNotice = !sessionNotice && state?.reason === 'signed_out';
  const noticeText =
    sessionNotice ??
    (state?.reason === 'signed_out'
      ? 'You have been signed out successfully.'
      : state?.reason === 'expired'
        ? 'Your session expired. Please sign in again.'
        : state?.reason === 'unauthorized'
          ? 'Please sign in to access the administration console.'
          : null);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#faf9f6] text-slate-900 dark:bg-[#080808] dark:text-neutral-100">
      {/* Interactive WebGL Plasma Background */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <Plasma
          color={theme === 'dark' ? '#e11d48' : '#b91c1c'}
          lightMode={theme !== 'dark'}
          opacity={theme === 'dark' ? 0.72 : 0.4}
          speed={0.95}
          scale={1.1}
          fade={0.25}
          mouseInteractive
        />
      </div>

      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-neutral-800 dark:bg-neutral-900/95"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={{ scale: 1.12, rotate: -6 }}
              whileTap={{ scale: 0.95 }}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-800 text-white shadow-xs"
            >
              <Droplets className="h-4 w-4" aria-hidden="true" />
            </motion.div>
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-neutral-100">
              Redline Emergency
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <motion.div whileHover={{ x: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Home
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-5">
          <motion.div
            key={shakeKey}
            initial={shakeKey === 0 ? { opacity: 0, y: 24, scale: 0.96 } : { x: 0 }}
            animate={
              shakeKey === 0
                ? { opacity: 1, y: 0, scale: 1 }
                : { x: [0, -7, 7, -5, 5, -2, 0] }
            }
            transition={
              shakeKey === 0
                ? { type: 'spring', stiffness: 240, damping: 22 }
                : { duration: 0.36 }
            }
            className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-md backdrop-blur-sm sm:p-8 dark:border-neutral-800 dark:bg-neutral-900/95"
          >
            <div className="flex items-center justify-between gap-2">
              <motion.div
                initial={{ scale: 0.6, rotate: -14, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
                className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-800 dark:bg-red-950/70 dark:text-red-400"
              >
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0, 0.4] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-xl border border-red-300 dark:border-red-800"
                />
                <Lock className="h-5 w-5" aria-hidden="true" />
              </motion.div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                <PulseBeacon className="bg-red-700 dark:bg-red-400" />
                <Database className="h-3 w-3 text-red-700 dark:text-red-400" aria-hidden="true" />
                {seedEnabled ? 'Seed Mode Enabled' : 'Live Backend Auth'}
              </span>
            </div>

            <StaggerGrid>
              <StaggerItem>
                <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-neutral-100">
                  Sign in to Redline Console
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-neutral-400">
                  {seedEnabled
                    ? 'Seed data mode is active. Authenticate with a demo operator account or test validation.'
                    : `Authenticating against ${API_CONFIG.baseUrl || 'configured backend API'}.`}
                </p>
              </StaggerItem>

              <AnimatePresence initial={false}>
                {noticeText && (
                  <motion.div
                    key="auth-notice"
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    transition={{ duration: 0.22 }}
                    role="status"
                    className={`mt-4 flex items-start gap-2 overflow-hidden rounded-lg border px-3 py-2.5 text-xs ${
                      isSignedOutNotice
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <AlertCircle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isSignedOutNotice ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{noticeText}</span>
                  </motion.div>
                )}

                {submitError && (
                  <motion.div
                    key="auth-error"
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    transition={{ duration: 0.22 }}
                    role="alert"
                    className="mt-4 flex items-start gap-2 overflow-hidden rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>{submitError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <StaggerItem>
                  <div>
                    <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                      Work Email <span className="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="admin@redline-emergency.org"
                      aria-invalid={Boolean(fieldErrors.email)}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-red-500 dark:focus:ring-red-900/40 ${
                        fieldErrors.email ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                      }`}
                    />
                    {fieldErrors.email && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        role="alert"
                        className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400"
                      >
                        {fieldErrors.email}
                      </motion.p>
                    )}
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div>
                    <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                      Password <span className="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <div className="relative mt-1">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) {
                            setFieldErrors((prev) => ({ ...prev, password: undefined }));
                          }
                        }}
                        placeholder="Enter your password"
                        aria-invalid={Boolean(fieldErrors.password)}
                        className={`w-full rounded-lg border bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-red-500 dark:focus:ring-red-900/40 ${
                          fieldErrors.password ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:text-slate-700 dark:text-neutral-500 dark:hover:text-neutral-200"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        role="alert"
                        className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400"
                      >
                        {fieldErrors.password}
                      </motion.p>
                    )}
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-900 disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        Sign In
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </motion.button>
                </StaggerItem>

                <StaggerItem>
                  <div className="relative my-2 flex items-center justify-center">
                    <div className="h-px w-full bg-slate-200 dark:bg-neutral-800" />
                    <span className="bg-white px-2 text-[11px] font-medium text-slate-400 dark:bg-neutral-900 dark:text-neutral-500">
                      OR
                    </span>
                    <div className="h-px w-full bg-slate-200 dark:bg-neutral-800" />
                  </div>
                  <GoogleSignInButton
                    onCredential={handleGoogleCredential}
                    onError={(msg) => setSubmitError(msg)}
                    disabled={submitting}
                  />
                </StaggerItem>
              </form>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-neutral-800 dark:text-neutral-400">
                <span>Need an operator account?</span>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-950"
                >
                  Register
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </StaggerGrid>
          </motion.div>

          {seedEnabled && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 22, delay: 0.2 }}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-neutral-200">
                <ShieldCheck className="h-4 w-4 text-red-700 dark:text-red-400" aria-hidden="true" />
                Seed Mode Demo Accounts (Local Only)
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400">
                Shown only because <code className="rounded bg-slate-100 px-1 dark:bg-neutral-800 dark:text-neutral-300">VITE_ENABLE_SEED_DATA=true</code>.
              </p>
              <div className="mt-3 space-y-2">
                {DEMO_ACCOUNTS.map((acc, idx) => (
                  <motion.div
                    key={acc.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.28, delay: 0.28 + idx * 0.08 }}
                    whileHover={{ x: 3, scale: 1.01 }}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs transition-colors hover:border-red-200 hover:bg-red-50/30 dark:border-neutral-800 dark:bg-neutral-800/50 dark:hover:border-red-800 dark:hover:bg-red-950/30"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-neutral-100">
                        {acc.name} <span className="font-normal text-slate-500 dark:text-neutral-400">({acc.role})</span>
                      </p>
                      <p className="truncate font-mono text-[11px] text-slate-600 dark:text-neutral-400">
                        {acc.email} / {acc.password}
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      disabled={submitting}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => void handleDemoSignIn(acc.email, acc.password)}
                      className="shrink-0 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-800 transition-colors hover:bg-red-100 disabled:opacity-50 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-950"
                    >
                      Quick Sign In
                    </motion.button>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
