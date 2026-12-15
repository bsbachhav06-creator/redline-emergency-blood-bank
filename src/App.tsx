import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ConsoleWorkspace = lazy(() =>
  import('./pages/ConsoleWorkspace').then((m) => ({ default: m.ConsoleWorkspace })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

function PageLoader() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-[#080808]"
      role="status"
      aria-label="Loading application"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-red-200 border-t-red-800 dark:border-red-900 dark:border-t-red-400" />
        <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">Loading Redline Emergency...</p>
      </div>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/dashboard" element={<Navigate to="/app/overview" replace />} />
                  <Route path="/app" element={<Navigate to="/app/overview" replace />} />
                  <Route
                    path="/app/:section"
                    element={
                      <ProtectedRoute>
                        <ConsoleWorkspace />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </MotionConfig>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
