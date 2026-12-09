/*
  People sign in with a username. Supabase needs an email behind every
  sign-in, so each account's email is its username at this made-up domain.
  No mail is ever sent to it: accounts are created already confirmed and the
  app has no "forgot password" email.

  scripts/create-user.mjs and scripts/seed-demo.mjs build the same address.
  If you change the domain here (or set STAFF_EMAIL_DOMAIN), change it there
  too, or existing people will not be able to sign in.
*/
export const STAFF_EMAIL_DOMAIN = process.env.STAFF_EMAIL_DOMAIN || "staff.rhumsvariety.store";

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/;

/** Longer than any real address; anything past this is refused before it is examined. */
const MAX_TYPED = 254;

/**
 * The email Supabase knows a sign-in by. A username becomes its address at
 * the staff domain; something typed with an @ is taken as a full email, for
 * accounts that were made with a real one. Null when it is neither.
 */
export function signInEmail(typed: string): string | null {
  if (typed.length > MAX_TYPED) return null;
  const value = typed.trim().toLowerCase();

  if (value.includes("@")) {
    // Checked by splitting, not with a pattern: a pattern here can be made to
    // take minutes on a crafted input.
    const parts = value.split("@");
    if (parts.length !== 2) return null;
    const [name, domain] = parts;
    const plausible = name.length > 0 && domain.includes(".") && !domain.startsWith(".") && !domain.endsWith(".");
    return plausible && !/\s/.test(value) ? value : null;
  }
  return USERNAME.test(value) ? `${value}@${STAFF_EMAIL_DOMAIN}` : null;
}
