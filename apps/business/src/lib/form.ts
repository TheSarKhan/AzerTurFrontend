import { isApiError } from '@aztrip/api';

/** Field level messages from a 422 response, empty otherwise. */
export function fieldErrors(e: unknown): Record<string, string> {
  return isApiError(e) ? e.fields : {};
}
