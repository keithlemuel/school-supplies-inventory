"use client";

import { useTransition, type ComponentProps } from "react";

import { signOut } from "@/features/auth/actions";

/**
 * The form around a sign-out button. Signing out ends by loading the login
 * page as a whole new page, not by moving to it inside the app: Next.js keeps
 * the pages you leave alive in the background, half-typed forms included, and
 * the next person to sign in on this tab could reach them with the Back
 * button. A full load throws all of that away.
 */
export function SignOutForm(props: Omit<ComponentProps<"form">, "action" | "onSubmit">) {
  const [leaving, startLeaving] = useTransition();

  return (
    <form
      {...props}
      aria-busy={leaving || undefined}
      // Only used for a press that lands before the page's scripts have loaded.
      // Nothing has been typed into such a fresh page, so ending the session is
      // enough: the page then finds nobody signed in and goes to the login page.
      action={signOut}
      onSubmit={(event) => {
        event.preventDefault();
        if (leaving) return;
        // Inside a transition, so a sign-out that fails shows the app's error
        // page instead of looking as if it had worked.
        startLeaving(async () => {
          await signOut();
          // Some browsers freeze the page being left and bring it back as it
          // was on Back. If this one ever comes back, it loads afresh.
          window.addEventListener("pageshow", (shown) => {
            if (shown.persisted) window.location.reload();
          });
          // `replace`, so Back cannot return to the page the button was on.
          window.location.replace("/login");
        });
      }}
    />
  );
}
