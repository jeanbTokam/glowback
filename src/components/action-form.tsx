"use client";
import { useActionState, useEffect, useRef } from "react";
import type { ActionState } from "@/lib/action-state";

/** A form bound to a server action that shows the action's result message inline. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  inlineMessage = false,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  inlineMessage?: boolean;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  const msg = state?.message && (
    <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-rose-600"}`} role="status">
      {state.message}
    </p>
  );
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {inlineMessage ? msg : msg && <div className="mt-2">{msg}</div>}
    </form>
  );
}
