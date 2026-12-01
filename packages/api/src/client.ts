import { ApiError } from './errors';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface TokenStore {
  get(): Tokens | null;
  set(tokens: Tokens | null): void;
}

export interface ApiClientOptions {
  /** Empty string uses same-origin paths (dev proxy). */
  baseUrl: string;
  /** Prefix of the audience, e.g. `/api/v1/business`. */
  authPath: string;
  tokens: TokenStore;
  /** Called when a refresh fails, so the app can send the user to the login page. */
  onSessionExpired: () => void;
}

type Query = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

function toQuery(q?: Query): string {
  if (!q) return '';
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v === null || v === undefined || v === '') continue;
    if (Array.isArray(v)) v.forEach((x) => p.append(k, String(x)));
    else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

export class ApiClient {
  private refreshing: Promise<boolean> | null = null;

  constructor(private readonly opts: ApiClientOptions) {}

  get<T>(path: string, query?: Query, signal?: AbortSignal) {
    return this.request<T>('GET', path + toQuery(query), undefined, signal);
  }
  post<T>(path: string, body?: unknown) {
    return this.request<T>('POST', path, body);
  }
  put<T>(path: string, body?: unknown) {
    return this.request<T>('PUT', path, body);
  }
  patch<T>(path: string, body?: unknown) {
    return this.request<T>('PATCH', path, body);
  }
  delete<T = void>(path: string) {
    return this.request<T>('DELETE', path);
  }

  /** Multipart upload (files). */
  upload<T>(path: string, form: FormData) {
    return this.request<T>('POST', path, form);
  }

  /** Downloads a file response (CSV export) as a Blob. */
  async download(path: string, query?: Query): Promise<{ blob: Blob; filename: string }> {
    const res = await this.raw('GET', path + toQuery(query));
    const cd = res.headers.get('Content-Disposition') ?? '';
    const filename = /filename="?([^";]+)"?/.exec(cd)?.[1] ?? 'export';
    return { blob: await res.blob(), filename };
  }

  private async raw(method: string, path: string, body?: unknown, signal?: AbortSignal, retried = false): Promise<Response> {
    const tokens = this.opts.tokens.get();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (tokens?.accessToken) headers.Authorization = `Bearer ${tokens.accessToken}`;
    let payload: BodyInit | undefined;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(`${this.opts.baseUrl}${path}`, { method, headers, body: payload, signal });
    const isAuthCall = path.startsWith(`${this.opts.authPath}/login`) || path.startsWith(`${this.opts.authPath}/refresh`);
    if (res.status === 401 && tokens && !retried && !isAuthCall) {
      if (await this.refresh()) return this.raw(method, path, body, signal, true);
      this.opts.onSessionExpired();
    }
    if (!res.ok) throw await this.toError(res);
    return res;
  }

  private async request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    const res = await this.raw(method, path, body, signal);
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  /**
   * One refresh at a time; concurrent 401s wait for the same attempt.
   * Resolves false only when the server says the refresh token is no longer valid. A busy or unreachable server
   * (429, 5xx, network) throws instead, so a temporary hiccup never signs the user out.
   */
  refresh(): Promise<boolean> {
    if (this.refreshing) return this.refreshing;
    const current = this.opts.tokens.get();
    if (!current) return Promise.resolve(false);
    this.refreshing = (async () => {
      try {
        const res = await fetch(`${this.opts.baseUrl}${this.opts.authPath}/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
        if (res.status === 429 || res.status >= 500) throw await this.toError(res);
        if (!res.ok) {
          this.opts.tokens.set(null);
          return false;
        }
        const data = (await res.json()) as Tokens;
        this.opts.tokens.set({ accessToken: data.accessToken, refreshToken: data.refreshToken });
        return true;
      } finally {
        this.refreshing = null;
      }
    })();
    return this.refreshing;
  }

  private async toError(res: Response): Promise<ApiError> {
    try {
      const j = await res.json();
      return new ApiError(res.status, j.code ?? 'ERROR', j.detail ?? j.title ?? 'Xəta baş verdi', j.fields ?? {});
    } catch {
      return new ApiError(res.status, 'ERROR', 'Xəta baş verdi');
    }
  }
}
