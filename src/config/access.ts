export const OWNER_EMAIL = 'sallahdinimillou131@gmail.com';

export function normalizeEmailKey(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

export function isValidEmailFormat(email: string): boolean {
  const normalized = normalizeEmailKey(email);
  return (
    normalized.length >= 3 &&
    normalized.length <= 200 &&
    /^[^/\s]+@[^/\s]+\.[^/\s]+$/.test(normalized)
  );
}

/**
 * UI-visibility helper only. Actual authorization enforcement happens exclusively
 * inside Firestore Security Rules (`isOwner()` and `isAuthorizedAccount()`).
 */
export function isOwnerAccount(email: string | null | undefined, emailVerified: boolean): boolean {
  return emailVerified && normalizeEmailKey(email) === OWNER_EMAIL;
}
