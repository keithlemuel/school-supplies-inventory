"use client";

import { useState } from "react";
import { cn } from "cn";
import { LockKeyhole, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFormAction } from "@/components/use-form-action";
import { signIn } from "@/features/auth/actions";

// Tall enough for a thumb, and 16px text so a phone does not zoom in on focus.
// The focus ring is pencil yellow. The inset shadow keeps the browser's
// autofill tint from repainting the field.
const field =
  "h-12 w-full rounded-xl border border-input bg-white pr-3.5 pl-11 text-base font-medium outline-none transition-[border-color,box-shadow] focus-visible:border-board focus-visible:ring-4 focus-visible:ring-pencil/50 autofill:shadow-[inset_0_0_0_100px_#fff]";

const label = "mb-1.5 block text-[0.95rem] font-semibold";

const icon = "pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground";

export function LoginForm() {
  const { state, pending, onSubmit, action } = useFormAction(signIn);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} onSubmit={onSubmit} className="mt-7">
      <label htmlFor="username" className={label}>
        Username
      </label>
      <div className="relative">
        <UserRound aria-hidden className={icon} />
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          autoFocus
          className={field}
        />
      </div>

      <label htmlFor="password" className={`${label} mt-4`}>
        Password
      </label>
      <div className="relative">
        <LockKeyhole aria-hidden className={icon} />
        <input
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          className={`${field} pr-18`}
        />
        <button
          type="button"
          aria-pressed={showPassword}
          aria-controls="password"
          onClick={() => setShowPassword((shown) => !shown)}
          className="absolute inset-y-1.5 right-1.5 rounded-lg px-2.5 text-sm font-semibold text-link outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {showPassword ? "Hide" : "Show"}
          <span className="sr-only"> password</span>
        </button>
      </div>

      {/* The line is always there so nothing jumps; it shakes each time an answer comes back wrong. */}
      <p role="alert" className={cn("mt-3 min-h-6 font-semibold text-old", state.message && !pending && "signin-refused")}>
        {state.message}
      </p>

      <Button type="submit" size="lg" disabled={pending} className="signin-submit mt-3 h-12 w-full rounded-xl text-base">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
