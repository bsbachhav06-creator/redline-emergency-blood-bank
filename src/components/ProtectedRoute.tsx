import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, sessionNotice, justLoggedOut } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          reason: justLoggedOut ? 'signed_out' : sessionNotice ? 'expired' : 'unauthorized',
        }}
      />
    );
  }

  return <>{children}</>;
}
