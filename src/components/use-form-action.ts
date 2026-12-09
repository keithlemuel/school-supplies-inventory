"use client";

import { startTransition, useActionState, type FormEvent } from "react";

import { idle, type ActionResult } from "@/lib/action-result";

/**
 * Runs a server action from a form without React clearing the fields
 * afterwards, so a rejected entry keeps what the person typed. (The one
 * exception is a submit made before the page's scripts have loaded: React
 * replays it through `action`, and that path does clear the fields.)
 */
export function useFormAction(action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>) {
  const [state, dispatch, pending] = useActionState(async (prev: ActionResult, formData: FormData) => {
    const result = await action(prev, formData);
    // A rejected entry keeps the stamp and remembered values of the last save,
    // so forms keyed on the stamp do not clear themselves on an error.
    return result.ok ? result : { ...result, stamp: prev.stamp, keep: prev.keep };
  }, idle);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  };
  // `action` covers a submit that happens before the page's scripts have loaded:
  // React holds it and replays it, instead of the browser reloading the page.
  return { state, pending, onSubmit, action: dispatch };
}
