import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * How the session cookie is stored. The browser never talks to Supabase
 * itself (only the server does), so page scripts have no need to read the
 * cookie: httpOnly keeps it away from them, and from anything injected into
 * the page.
 */
export const sessionCookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
