import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

import type { Database } from "@/lib/database.types";
import { sessionCookieOptions } from "./cookie-options";
import { supabasePublishableKey, supabaseUrl } from "./env";

/** Supabase client for Server Components and Server Actions. Acts as the signed-in user. */
export async function createClient() {
  // The auth client reads the clock as soon as it starts, so everything that
  // uses it must render at request time, never as part of a prerendered shell.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot set cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
}
