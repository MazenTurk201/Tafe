import { config } from './config';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export const getToken = (): string | null => {
  try {
    return localStorage.getItem(config.tokenKey);
  } catch {
    return null;
  }
};

export const setToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(config.tokenKey, token);
    else localStorage.removeItem(config.tokenKey);
  } catch {
    /* ignore */
  }
};

function buildUrl(path: string, query?: RequestOptions['query']) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') qs.append(k, String(v));
  }
  const s = qs.toString();
  return `${config.baseUrl.replace(/\/+$/, '')}${path}${s ? `?${s}` : ''}`;
}

function unwrap<T>(json: unknown): T {
  const key = config.unwrapKey;
  if (key && typeof json === 'object' && json !== null && key in json) {
    return (json as Record<string, unknown>)[key] as T;
  }
  return json as T;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const token = getToken();

  const res = await fetch(buildUrl(path, opts.query), {
    method: opts.method ?? 'GET',
    signal: opts.signal,
    // credentials: 'include', // ← فكّه لو الباك بيستخدم cookies بدل JWT
    headers: {
      Accept: 'application/json',
      ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `${config.authScheme} ${token}` } : {}),
      ...opts.headers,
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('onda:unauthorized'));
    // ASP.NET: نص عادي، أو ProblemDetails { title, detail }، أو ModelState { errors: {...} }
    const o = typeof json === 'object' && json !== null ? (json as Record<string, unknown>) : null;
    const message =
      typeof json === 'string' && json
        ? json
        : String(o?.detail ?? o?.message ?? o?.title ?? res.statusText ?? 'Request failed');
    throw new ApiError(res.status, message, json);
  }

  return unwrap<T>(json);
}
