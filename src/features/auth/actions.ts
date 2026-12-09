"use server";

import { redirect } from "next/navigation";

import type { ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { signInEmail } from "./username";

export async function signIn(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!username.trim() || !password) {
    return { ok: false, message: "Enter your username and password." };
  }

  // A username that could not exist, or a password no real one could be, is
  // answered the same way as a wrong one.
  const email = signInEmail(username);
  if (!email || password.length > 256) {
    return { ok: false, message: "Wrong username or password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials") {
      return { ok: false, message: "Wrong username or password." };
    }
    if (error.code === "email_not_confirmed") {
      return { ok: false, message: "This account has not been confirmed yet. Ask whoever set it up to confirm it." };
    }
    // Anything else is not about what was typed: the site could not talk to
    // its sign-in service (a wrong address or key in the site's settings, or
    // the service being down). The detail goes to the server log.
    console.error("[sign-in]", error.status, error.code ?? error.name, error.message);
    return {
      ok: false,
      message: `Sign-in is not working right now, and it is not your password. The site could not reach its sign-in service (${error.status ?? 0}).`,
    };
  }

  // A correct password is not enough: the account also has to be marked as
  // staff. Only staff can read profiles, their own included, so finding the
  // row is the test.
  const { data: profile } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return {
      ok: false,
      message: "This account has not been switched on yet. Ask the owner to mark it as staff.",
    };
  }
  redirect("/");
}

/**
 * Ends the session and nothing more. Where the browser goes next is left to
 * `SignOutForm`, which loads the login page as a whole new page; a redirect
 * from here would only move there inside the app and keep the last person's
 * half-typed forms alive behind it.
 */
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}
