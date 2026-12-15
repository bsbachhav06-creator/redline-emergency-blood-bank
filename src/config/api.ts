import { ENV } from './env';

/**
 * Centralized API configuration and endpoint registry.
 * Update endpoints here when integrating or evolving the backend without touching UI components.
 */
export const API_CONFIG = {
  baseUrl: ENV.apiBaseUrl,
  timeoutMs: ENV.apiTimeoutMs,
} as const;

export const API_ENDPOINTS = {
  health: '/health/',
  healthDatabase: '/health/database/',
  auth: {
    login: '/auth/login',
    google: '/auth/google/',
    register: '/auth/register',
    logout: '/auth/logout/',
    me: '/auth/me/',
    refresh: '/auth/token/refresh/',
    verify: '/auth/token/verify/',
  },
  donors: {
    base: '/donors',
    byId: (id: number | string) => `/donors/${id}`,
  },
  hospitals: {
    base: '/hospitals',
    byId: (id: number | string) => `/hospitals/${id}`,
  },
  recipients: {
    base: '/recipients',
    byId: (id: number | string) => `/recipients/${id}`,
  },
  bloodBanks: {
    base: '/blood-banks',
    byId: (id: number | string) => `/blood-banks/${id}`,
  },
  bloodStock: {
    base: '/blood-stock',
    byId: (id: number | string) => `/blood-stock/${id}`,
  },
  donations: {
    base: '/donations',
    byId: (id: number | string) => `/donations/${id}`,
  },
  bloodRequests: {
    base: '/blood-requests',
    byId: (id: number | string) => `/blood-requests/${id}`,
  },
  transactions: {
    base: '/transactions',
    byId: (id: number | string) => `/transactions/${id}`,
  },
  doctors: {
    base: '/doctors',
    byId: (id: number | string) => `/doctors/${id}`,
  },
  staff: {
    base: '/staff',
    byId: (id: number | string) => `/staff/${id}`,
  },
  bloodTests: {
    base: '/blood-tests',
    byId: (id: number | string) => `/blood-tests/${id}`,
  },
  appointments: {
    base: '/appointments',
    byId: (id: number | string) => `/appointments/${id}`,
  },
} as const;
