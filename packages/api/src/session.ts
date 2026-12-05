import { isApiError } from './errors';

/**
 * Signs out on the server for real. A busy, restarting or unreachable server is retried and then reported (the caller
 * keeps the session and tells the user), because clearing only the browser would leave a working session behind.
 * Any other answer means the session is already unusable, which is the goal.
 */
export async function revokeSession(post: () => Promise<unknown>, delayMs = 1500): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await post();
      return;
    } catch (e) {
      if (isApiError(e) && e.status < 500 && e.status !== 429) return;
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, delayMs * 2 ** attempt));
    }
  }
}

export const LOGOUT_FAILED = 'Çıxış alınmadı: server cavab vermir, sessiya hələ açıqdır. Yenidən cəhd edin.';
