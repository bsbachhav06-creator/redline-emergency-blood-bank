import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RegisterPage } from '../pages/RegisterPage';

function renderAt(initialRoute: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/app/:section"
            element={
              <ProtectedRoute>
                <div>Protected Console Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('Routing, Auth Guard, Landing, Login, and 404 pages', () => {
  it('renders the Landing Page on / with Sign In CTA, quotes, and 3D CircularCarousel', async () => {
    renderAt('/');
    expect(screen.getByText(/Coordinated blood bank operations/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sign In to Console/i })).toHaveAttribute('href', '/login');
    expect(screen.getByText(/A single pint can save three lives/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show quote 2/i }));
    expect(await screen.findByText(/Heroes do not always wear capes/i)).toBeInTheDocument();

    const carousel = screen.getByRole('region', { name: /Operational capabilities carousel/i });
    expect(carousel).toHaveAttribute('data-shape', 'panorama');
  });

  it('redirects unauthenticated access to /app/overview to /login with notice', async () => {
    renderAt('/app/overview');
    expect(await screen.findByRole('heading', { name: /Sign in to Redline Console/i })).toBeInTheDocument();
    expect(screen.getByText(/Please sign in to access the administration console/i)).toBeInTheDocument();
  });

  it('validates login form inputs and signs in with demo credentials in seed mode', async () => {
    renderAt('/login');

    fireEvent.click(screen.getByRole('button', { name: /^Sign In$/i }));
    expect(await screen.findByText(/Email address is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();

    const quickBtns = screen.getAllByRole('button', { name: /Quick Sign In/i });
    fireEvent.click(quickBtns[0]);

    await waitFor(() => {
      expect(screen.getByText('Protected Console Content')).toBeInTheDocument();
    });
  });

  it('validates registration form inputs and creates a new Seed Mode account', async () => {
    renderAt('/register');

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));
    expect(await screen.findByText(/Full name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Work email is required/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Dr. Sara Khan' } });
    fireEvent.change(screen.getByLabelText(/Work Email/i), { target: { value: 'sara.khan@hospital.org' } });
    fireEvent.change(screen.getByLabelText(/Facility/i), { target: { value: 'City Blood Bank' } });
    fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'SecurePass123' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: 'SecurePass123' } });

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(screen.getByText('Protected Console Content')).toBeInTheDocument();
    });
  });

  it('renders 404 Not Found page on unknown routes with Homepage and Back buttons', () => {
    renderAt('/unknown/nested/route');
    expect(screen.getByText(/404 • NOT FOUND/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Return to Homepage/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: /Go Back/i })).toBeInTheDocument();
  });
});
