export const ALLOWED_EMAILS = ['alamsah.anas@gmail.com'] as const;

export const ACCESS_DENIED_MESSAGE = 'Akses Ditolak. Hubungi Administrator.';

export function normalizeEmail(email: string | null | undefined): string {
  return (email || '').trim().toLowerCase();
}

export function isAuthorizedEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined
): boolean {
  if (emailVerified !== true) return false;
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return ALLOWED_EMAILS.some((allowed) => allowed === normalized);
}
