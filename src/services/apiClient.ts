import { API_CONFIG } from '../config/api';

export type ApiErrorCode =
  | 'CONFIGURATION_ERROR'
  | 'NETWORK_ERROR'
  | 'CORS_ERROR'
  | 'TIMEOUT_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

export interface ApiErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, unknown>;
  };
  message?: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(message: string, status = 0, code: ApiErrorCode = 'UNKNOWN_ERROR', details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  skipAuth?: boolean;
}

type TokenProvider = () => string | null;
type UnauthorizedHandler = (reason: 'expired' | 'unauthorized') => void;

class ApiClient {
  private tokenProvider: TokenProvider = () => null;
  private unauthorizedHandler: UnauthorizedHandler | null = null;

  public setTokenProvider(provider: TokenProvider): void {
    this.tokenProvider = provider;
  }

  public setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
    this.unauthorizedHandler = handler;
  }

  private resolveUrl(path: string): string {
    if (!API_CONFIG.baseUrl) {
      throw new ApiError(
        'Backend API URL is not configured (VITE_API_BASE_URL is empty while seed data is disabled).',
        0,
        'CONFIGURATION_ERROR',
      );
    }
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${API_CONFIG.baseUrl}${cleanPath}`;
  }

  private mapStatusToCode(status: number, envelopeCode?: string): ApiErrorCode {
    if (envelopeCode === 'VALIDATION_ERROR') return 'VALIDATION_ERROR';
    if (envelopeCode === 'CONFLICT' || envelopeCode === 'FOREIGN_KEY_CONSTRAINT') return 'CONFLICT';
    if (status === 401) return 'UNAUTHORIZED';
    if (status === 403) return 'FORBIDDEN';
    if (status === 404) return 'NOT_FOUND';
    if (status === 409) return 'CONFLICT';
    if (status === 400 || status === 422) return 'VALIDATION_ERROR';
    if (status >= 500) return 'SERVER_ERROR';
    return 'UNKNOWN_ERROR';
  }

  private async parseErrorResponse(response: Response): Promise<ApiError> {
    const rawText = await response.text().catch(() => '');
    let parsed: ApiErrorEnvelope | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as ApiErrorEnvelope;
      } catch {
        parsed = null;
      }
    }

    const message =
      parsed?.error?.message ||
      parsed?.message ||
      rawText ||
      `Request failed with status ${response.status} (${response.statusText || 'Error'}).`;

    const code = this.mapStatusToCode(response.status, parsed?.error?.code);
    return new ApiError(message, response.status, code, parsed?.error?.details);
  }

  public async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const url = this.resolveUrl(path);
    const { body, headers: customHeaders, timeoutMs = API_CONFIG.timeoutMs, skipAuth = false, ...rest } = options;

    const headers = new Headers(customHeaders);
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

    if (!isFormData && body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    if (!skipAuth) {
      const token = this.tokenProvider();
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...rest,
        headers,
        signal: controller.signal,
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : typeof body === 'string'
                ? body
                : JSON.stringify(body),
      });

      if (response.status === 401) {
        if (!skipAuth && this.unauthorizedHandler) {
          this.unauthorizedHandler('unauthorized');
        }
        throw await this.parseErrorResponse(response);
      }

      if (!response.ok) {
        throw await this.parseErrorResponse(response);
      }

      if (response.status === 204) {
        return undefined as T;
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        return (text ? JSON.parse(text) : undefined) as T;
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError(
          `Request timed out after ${Math.round(timeoutMs / 1000)}s. Please check backend availability and try again.`,
          408,
          'TIMEOUT_ERROR',
        );
      }
      if (error instanceof TypeError) {
        throw new ApiError(
          'Unable to reach the backend server. Verify the API URL is running and CORS headers allow requests from this origin.',
          0,
          'CORS_ERROR',
        );
      }
      throw new ApiError(
        error instanceof Error ? error.message : 'Unexpected network error occurred.',
        0,
        'NETWORK_ERROR',
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  public get<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  public post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  public put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PUT', body });
  }

  public patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }

  public delete<T = void>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }

  public upload<T>(path: string, formData: FormData, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body: formData });
  }
}

export const apiClient = new ApiClient();
