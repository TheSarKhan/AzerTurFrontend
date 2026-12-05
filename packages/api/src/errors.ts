/** Error shape returned by the backend (RFC 7807 plus a stable `code` and per-field messages). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isValidation() {
    return this.status === 422;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNotFound() {
    return this.status === 404;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

/** Human message for any thrown value. */
export function errorMessage(e: unknown, fallback = 'Gözlənilməz xəta baş verdi'): string {
  // 502-504 come from the gateway while the API restarts: say so instead of blaming the visitor's internet
  if (e instanceof ApiError) return e.status >= 500 ? 'Server hazırda cavab vermir. Bir neçə saniyədən sonra yenidən cəhd edin.' : e.message || fallback;
  if (e instanceof TypeError) return 'Serverə qoşulmaq alınmadı. Bir neçə saniyədən sonra yenidən cəhd edin; davam edərsə internet bağlantısını yoxlayın.';
  return fallback;
}
