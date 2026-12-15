import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Droplets,
  Eye,
  EyeOff,
  UserPlus,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import { Plasma } from '../components/ui/Plasma';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RegisterErrors {
  name?: string;
  email?: string;
  facility?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated, register, clearSessionNotice } = useAuth();
  const { theme } = useTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Coordinator' | 'Administrator'>('Coordinator');
  const [facility, setFacility] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/app/overview', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const validate = (): boolean => {
    const next: RegisterErrors = {};
    if (!name.trim()) {
      next.name = 'Full name is required.';
    } else if (name.trim().length < 2) {
      next.name = 'Name must be at least 2 characters.';
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Work email is required.';
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.';
    }

    if (!facility.trim()) {
      next.facility = 'Facility or blood bank name is required.';
    }

    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }

    if (!confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      setShakeKey((k) => k + 1);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);
    clearSessionNotice();
    try {
      await register({
        name,
        email,
        password,
        role,
        facility,
      });
      navigate('/app/overview', { replace: true });
    } catch (err) {
      setShakeKey((k) => k + 1);
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to register account. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const clearFieldError = (key: keyof RegisterErrors) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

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
            <Link
              to="/login"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Sign In
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Home
            </Link>
          </div>
        </div>
      </motion.header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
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
            <div className="flex items-center gap-2">
              <motion.div
                initial={{ scale: 0.6, rotate: -14, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
                className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-800 dark:bg-red-950/70 dark:text-red-400"
              >
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </motion.div>
            </div>

            <StaggerGrid>
              <StaggerItem>
                <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-neutral-100">
                  Create Operator Account
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-neutral-400">
                  Register your operator profile to access the Redline Emergency blood bank console.
                </p>
              </StaggerItem>

              <AnimatePresence initial={false}>
                {submitError && (
                  <motion.div
                    key="register-error"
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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="register-name" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                        Full Name <span className="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <input
                        id="register-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          clearFieldError('name');
                        }}
                        placeholder="Dr. Ananya Rao"
                        aria-invalid={Boolean(fieldErrors.name)}
                        className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-red-500 dark:focus:ring-red-900/40 ${
                          fieldErrors.name ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                        }`}
                      />
                      {fieldErrors.name && (
                        <p role="alert" className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="register-role" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                        Role <span className="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <select
                        id="register-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as 'Coordinator' | 'Administrator')}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:focus:border-red-500 dark:focus:ring-red-900/40"
                      >
                        <option value="Coordinator">Coordinator</option>
                        <option value="Administrator">Administrator</option>
                      </select>
                    </div>
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div>
                    <label htmlFor="register-email" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                      Work Email <span className="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="register-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError('email');
                      }}
                      placeholder="coordinator@hospital.org"
                      aria-invalid={Boolean(fieldErrors.email)}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-red-500 dark:focus:ring-red-900/40 ${
                        fieldErrors.email ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p role="alert" className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div>
                    <label htmlFor="register-facility" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                      Facility / Blood Bank <span className="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="register-facility"
                      type="text"
                      value={facility}
                      onChange={(e) => {
                        setFacility(e.target.value);
                        clearFieldError('facility');
                      }}
                      placeholder="Life Care Blood Bank — Mumbai"
                      aria-invalid={Boolean(fieldErrors.facility)}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-red-500 dark:focus:ring-red-900/40 ${
                        fieldErrors.facility ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                      }`}
                    />
                    {fieldErrors.facility && (
                      <p role="alert" className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                        {fieldErrors.facility}
                      </p>
                    )}
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="register-password" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                        Password <span className="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <div className="relative mt-1">
                        <input
                          id="register-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            clearFieldError('password');
                          }}
                          placeholder="Min 8 characters"
                          aria-invalid={Boolean(fieldErrors.password)}
                          className={`w-full rounded-lg border bg-white py-2 pr-9 pl-3 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-red-500 dark:focus:ring-red-900/40 ${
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
                        <p role="alert" className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="register-confirm" className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                        Confirm Password <span className="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <input
                        id="register-confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          clearFieldError('confirmPassword');
                        }}
                        placeholder="Re-enter password"
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                        className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-red-500 dark:focus:ring-red-900/40 ${
                          fieldErrors.confirmPassword ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-neutral-700'
                        }`}
                      />
                      {fieldErrors.confirmPassword && (
                        <p role="alert" className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                          {fieldErrors.confirmPassword}
                        </p>
                      )}
                    </div>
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
                        Creating account...
                      </>
                    ) : (
                      <>
                        Create Account
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </motion.button>
                </StaggerItem>
              </form>

              <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-600 dark:border-neutral-800 dark:text-neutral-400">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-red-800 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">
                  Sign In
                </Link>
              </p>
            </StaggerGrid>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
