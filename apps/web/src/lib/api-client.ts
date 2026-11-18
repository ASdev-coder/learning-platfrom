import {
  API_ROUTES,
  type ApiError as ApiErrorBody,
  type AuthTokens,
  type RefreshRequest,
} from '@edtech/shared';

import { API_URL } from '@/lib/env';
import { useAuthStore } from '@/stores/auth-store';

/** Every failed request rejects with this error; its fields follow the shared `ApiError` body. */
export class ApiError extends Error implements ApiErrorBody {
  readonly statusCode: number;
  readonly error: string;
  readonly details?: unknown;

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.statusCode = body.statusCode;
    this.error = body.error;
    this.details = body.details;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

type QueryValue = string | number | boolean | null | undefined;

/**
 * JSON body, or a function returning it. A function is called before every attempt, so a
 * retry after refresh sends values read at that moment (e.g. the rotated refresh token).
 */
export type RequestBody = unknown;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: RequestBody;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  /** Attach the access token and refresh on 401 (default `true`). */
  auth?: boolean;
}

type SessionExpiredHandler = () => void;
let onSessionExpired: SessionExpiredHandler = () => {};

/**
 * Called after a failed refresh, once the session has been cleared. The app uses it to drop
 * the query cache; the redirect to `/login` is done by the route guard reacting to the store.
 */
export function setSessionExpiredHandler(handler: SessionExpiredHandler): void {
  onSessionExpired = handler;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: Partial<ApiErrorBody> | undefined;
  try {
    body = (await response.json()) as Partial<ApiErrorBody>;
  } catch {
    body = undefined;
  }
  const raw: unknown = body?.message;
  const message = Array.isArray(raw) ? raw.join(', ') : typeof raw === 'string' ? raw : undefined;
  if (body?.details !== undefined) console.error('ApiError details', body.details);
  return new ApiError({
    statusCode: body?.statusCode ?? response.status,
    error: body?.error ?? (response.statusText || 'Error'),
    message: message || response.statusText || `Request failed with status ${response.status}`,
    details: body?.details,
  });
}

async function send(
  path: string,
  options: RequestOptions,
  accessToken: string | null,
): Promise<Response> {
  const body: unknown = typeof options.body === 'function' ? options.body() : options.body;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: options.signal,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiError({
      statusCode: 0,
      error: 'Network Error',
      message: 'Could not reach the server. Check your connection and try again.',
    });
  }
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Single in-flight refresh shared by all requests that got 401 at the same time. */
let refreshPromise: Promise<string | null> | null = null;

async function doRefresh(): Promise<string | null> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const body: RefreshRequest = { refreshToken };
    const response = await send(API_ROUTES.auth.refresh, { method: 'POST', body }, null);
    if (!response.ok) return null;
    const tokens = await parse<AuthTokens>(response);
    useAuthStore.getState().setTokens(tokens);
    return tokens.accessToken;
  } catch {
    return null;
  }
}

/** Refreshes the token pair; resolves to the new access token or `null` when refresh failed. */
export function refreshSession(): Promise<string | null> {
  refreshPromise ??= doRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

/** Clears the session once (concurrent requests sharing a failed refresh notify only once). */
function expireSession(): void {
  const { accessToken, refreshToken, clearSession } = useAuthStore.getState();
  if (accessToken === null && refreshToken === null) return;
  clearSession();
  onSessionExpired();
}

/** fetch wrapper: base URL, JSON, bearer token, one refresh + retry on 401, `ApiError` on failure. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const auth = options.auth ?? true;
  const token = auth ? useAuthStore.getState().accessToken : null;
  let response = await send(path, options, token);

  if (response.status === 401 && auth && token) {
    // Another request may have rotated the tokens meanwhile: reuse them instead of refreshing.
    const current = useAuthStore.getState().accessToken;
    const newToken = current && current !== token ? current : await refreshSession();
    if (!newToken) {
      expireSession();
      throw await toApiError(response);
    }
    response = await send(path, options, newToken);
    if (response.status === 401) {
      expireSession();
    }
  }

  if (!response.ok) throw await toApiError(response);
  return parse<T>(response);
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: RequestBody, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: RequestBody, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
};
