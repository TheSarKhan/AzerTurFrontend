/** Mirrors the server rule, so the mistake shows before the request. */
export function passwordProblem(p: string): string | undefined {
  return p.length < 8 || !/\d/.test(p) || !/\p{L}/u.test(p) ? 'Parol ən azı 8 simvol olmalı, hərf və rəqəm ehtiva etməlidir' : undefined;
}

/** A password an administrator can read out: no look-alike characters. */
export function generatePassword(length = 12): string {
  const letters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = letters + digits;
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint32Array(length));
    const p = Array.from(bytes, (b) => all[b % all.length]).join('');
    if (!passwordProblem(p)) return p;
  }
}
