"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-bold text-white">Log in</h1>
      {state?.message && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{state.message}</p>}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="btn w-full" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
      <p className="text-center text-sm text-slate-400">
        New here? <Link className="font-semibold text-orange-300" href="/signup">Create a free account</Link>
      </p>
    </form>
  );
}
