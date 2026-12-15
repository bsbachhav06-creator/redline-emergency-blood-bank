import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { API_CONFIG } from '../config/api';
import { SEED_CONFIG } from '../config/seed';
import { mockBloodBankService } from '../services/mockBloodBankService';

describe('Full App integration across Seed Mode A and Live Mode B', () => {
  beforeEach(() => {
    mockBloodBankService.simulatedDelayMs = 0;
    mockBloodBankService.simulateError = false;
    window.history.pushState({}, '', '/');
  });

  it('completes Landing -> Login -> Overview -> Donors -> Header Home -> Sign Out -> 404 flow in Seed Mode', async () => {
    render(<App />);

    // 1. Landing Page
    expect(
      await screen.findByText(/Coordinated blood bank operations/i, {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    const signInLink = screen.getByRole('link', { name: /Sign In to Console/i });
    fireEvent.click(signInLink);

    // 2. Login Page
    expect(
      await screen.findByRole('heading', { name: /Sign in to Redline Console/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    const quickBtns = screen.getAllByRole('button', { name: /Quick Sign In/i });
    fireEvent.click(quickBtns[0]);

    // 3. Dashboard Overview
    expect(
      await screen.findByText(/Stock Levels by Blood Group/i, {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Registered Donors/i)).toBeInTheDocument();

    // 4. Sidebar is hidden initially; open via Menu button and navigate to Donors
    expect(screen.queryByRole('link', { name: /Donors/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Menu$/i }));
    const donorsNav = await screen.findByRole('link', { name: /Donors/i });
    fireEvent.click(donorsNav);
    expect(
      await screen.findByRole('heading', { name: /Donors Directory/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText('Rohi Sharma')).length).toBeGreaterThan(0);

    // 5. Open Add Donor modal and close it
    fireEvent.click(screen.getByRole('button', { name: /Add Donor/i }));
    expect(await screen.findByRole('heading', { name: /Create Donor/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));

    // 6. Verify header action bar renders Emergency, ThemeToggle, and Home, and toggles Dark/Light mode
    expect(screen.getByRole('link', { name: /Home/i })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('button', { name: /Test Error State/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reset Seed/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Seed Data Mode \(Local Sample\)/i)).not.toBeInTheDocument();

    const toDarkBtn = screen.getByRole('button', { name: /Switch to dark mode/i });
    fireEvent.click(toDarkBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('redline_theme_v1')).toBe('dark');
    const toLightBtn = screen.getByRole('button', { name: /Switch to light mode/i });
    fireEvent.click(toLightBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('redline_theme_v1')).toBe('light');

    // 7. Sign Out from sidebar clears session and redirects cleanly to /login
    fireEvent.click(screen.getByRole('button', { name: /^Sign Out$/i }));
    expect(await screen.findByText(/You have been signed out successfully/i)).toBeInTheDocument();

    // 8. Public unknown route renders 404 Not Found even when signed out
    window.history.pushState({}, '', '/nonexistent-public-page');
    fireEvent(window, new PopStateEvent('popstate'));
    expect(await screen.findByText(/404 • NOT FOUND/i)).toBeInTheDocument();
  }, 15000);

  it('displays empty state with zero fake records when backend returns empty arrays in Live Mode', async () => {
    const originalEnabled = SEED_CONFIG.enabled;
    const originalBaseUrl = API_CONFIG.baseUrl;
    Object.defineProperty(SEED_CONFIG, 'enabled', { value: false, configurable: true });
    Object.defineProperty(API_CONFIG, 'baseUrl', { value: 'http://localhost:8000/api', configurable: true });

    window.sessionStorage.setItem(
      'redline_bbms_session_v1',
      JSON.stringify({
        token: 'live-test-token',
        expiresAt: Date.now() + 60000,
        user: { id: '1', name: 'Live Operator', email: 'op@hospital.org', role: 'Administrator' },
        mode: 'live',
      }),
    );

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    try {
      window.history.pushState({}, '', '/app/donors');
      render(<App />);
      expect(await screen.findByText(/No donors directory yet/i)).toBeInTheDocument();
      expect(screen.queryByText('Rohi Sharma')).not.toBeInTheDocument();
    } finally {
      fetchSpy.mockRestore();
      Object.defineProperty(SEED_CONFIG, 'enabled', { value: originalEnabled, configurable: true });
      Object.defineProperty(API_CONFIG, 'baseUrl', { value: originalBaseUrl, configurable: true });
    }
  });

  it('displays clean API error state without fake records when backend fails in Live Mode', async () => {
    const originalEnabled = SEED_CONFIG.enabled;
    Object.defineProperty(SEED_CONFIG, 'enabled', { value: false, configurable: true });

    window.sessionStorage.setItem(
      'redline_bbms_session_v1',
      JSON.stringify({
        token: 'live-test-token',
        expiresAt: Date.now() + 60000,
        user: { id: '1', name: 'Live Operator', email: 'op@hospital.org', role: 'Administrator' },
        mode: 'live',
      }),
    );

    try {
      window.history.pushState({}, '', '/app/donors');
      render(<App />);
      expect(await screen.findByText(/Unable to load records/i)).toBeInTheDocument();
      expect(screen.getByText(/Backend API URL is not configured/i)).toBeInTheDocument();
      expect(screen.queryByText('Rohi Sharma')).not.toBeInTheDocument();
    } finally {
      Object.defineProperty(SEED_CONFIG, 'enabled', { value: originalEnabled, configurable: true });
    }
  });

  it('opens Emergency Case Dispatch modal and creates a High-priority blood request in Seed Mode', async () => {
    window.sessionStorage.setItem(
      'redline_bbms_session_v1',
      JSON.stringify({
        token: 'seed-test-token',
        expiresAt: Date.now() + 60000,
        user: { id: 'usr-admin-1', name: 'Dr. Kavya Menon', email: 'admin@redline-emergency.org', role: 'Administrator' },
        mode: 'seed',
      }),
    );

    window.history.pushState({}, '', '/app/overview');
    render(<App />);

    expect(await screen.findByText(/Stock Levels by Blood Group/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Emergency$/i }));

    expect(
      await screen.findByRole('heading', { name: /Emergency Case Dispatch/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'O+' }));
    fireEvent.click(screen.getByRole('button', { name: /Dispatch O\+ Emergency/i }));

    expect(await screen.findByText(/Emergency Blood Request #/i)).toBeInTheDocument();
  }, 15000);
});
