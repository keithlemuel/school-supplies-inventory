import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { sessionCookieOptions } from "@/lib/supabase/cookie-options";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Keeps the Supabase session cookie fresh and sends signed-out visitors to the
 * login page. The database enforces the same rule on every read and write.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;

  if (!signedIn && pathname !== "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // A signed-in visitor is left on /login on purpose: pages send people there
  // when their account no longer exists, and bouncing them back would loop.

  return response;
}

export const config = {
  // Everything goes through the sign-in check except Next's own assets and
  // these exact public files. Named one by one on purpose: a pattern such as
  // "anything ending in .png" would also let /items/x.png skip the check.
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico$|icon\\.svg$|apple-icon$|manifest\\.webmanifest$|delivery-receipt-banner\\.jpg$).*)",
  ],
};
