"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { cn } from "cn";

import { controlClass } from "@/components/control-class";
import { Button } from "@/components/ui/button";

type FieldWiring = {
  /** Spread onto the control: the id the label points at, and the error or hint read out with it. */
  control: { id: string; "aria-invalid": true | undefined; "aria-describedby": string | undefined };
  labelId: string;
};

const FieldContext = React.createContext<FieldWiring | null>(null);

/**
 * What ties a control to the Field around it. TextInput, TextArea, Select,
 * Combobox, DatePicker and ItemPicker all read it, so no form has to repeat
 * ids or `aria-invalid` by hand. Null outside a Field, where the control
 * brings its own label.
 */
export function useField() {
  return React.useContext(FieldContext);
}

/** A label, its control, and the error or hint under it. */
export function Field({
  label,
  hint,
  error,
  optional,
  className,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  // Made up here instead of passed in: Next.js keeps the page you just left
  // in the document, hidden, so two forms with a "quantity" box can be there
  // at once and a fixed id would point the label at the wrong one.
  const id = React.useId();
  const labelId = `${id}-label`;
  const invalid = Boolean(error);
  // The error takes the hint's place on screen, so it is also what gets read out.
  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const wiring = React.useMemo<FieldWiring>(
    () => ({ control: { id, "aria-invalid": invalid || undefined, "aria-describedby": messageId }, labelId }),
    [id, labelId, invalid, messageId],
  );

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label id={labelId} htmlFor={id} className="text-sm font-semibold text-foreground">
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </label>
      <FieldContext value={wiring}>{children}</FieldContext>
      {error ? (
        <p id={messageId} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * For a second control that shares a Field's row, such as the unit beside a
 * quantity. It has a label of its own, so the Field's label, error and hint
 * stay with the main control.
 */
export function FieldAside({ children }: { children: React.ReactNode }) {
  return <FieldContext value={null}>{children}</FieldContext>;
}

// In both controls below the caller's own props come after the Field's, so a
// control outside a Field (or with a special case) can still set them itself.

export function TextInput({ className, ...props }: React.ComponentProps<"input">) {
  return <input {...useField()?.control} {...props} className={cn(controlClass, "h-10", className)} />;
}

export function TextArea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea {...useField()?.control} {...props} className={cn(controlClass, "min-h-20 py-2", className)} />;
}

export function SubmitButton({
  children,
  pendingLabel,
  ...props
}: React.ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button {...props} type="submit" disabled={pending || props.disabled}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}

export function FormMessage({ ok, message }: { ok: boolean; message?: string }) {
  // On a phone the message sits above the fold while the button pressed is
  // below it, so each new message is brought into view.
  const ref = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => {
    if (message) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [message, ok]);

  if (!message) return null;
  return (
    <p
      ref={ref}
      role={ok ? "status" : "alert"}
      className={cn(
        "rounded-md border px-3 py-2 text-sm font-medium",
        ok ? "border-fresh/30 bg-fresh/8 text-fresh" : "border-destructive/30 bg-destructive/8 text-destructive",
      )}
    >
      {message}
    </p>
  );
}
