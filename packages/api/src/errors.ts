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
  if (e instanceof ApiError) return e.message || fallback;
  if (e instanceof TypeError) return 'Serverlə əlaqə yoxdur. İnternet bağlantısını yoxlayın.';
  return fallback;
}
