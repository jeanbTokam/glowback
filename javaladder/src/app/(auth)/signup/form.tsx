"use client";
import { useActionState } from "react";
import Link from "next/link";
import { signup } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const err = (k: string) => state?.errors?.[k] && <p className="mt-1 text-xs text-rose-400">{state.errors[k]}</p>;
  return (
    <form action={action} className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-white">Start climbing</h1>
        <p className="mt-1 text-sm text-slate-400">Free account. Your progress is saved as you go.</p>
      </div>
      <div>
        <label className="label" htmlFor="name">Name</label>
        <input className="input" id="name" name="name" autoComplete="name" required />
        {err("name")}
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        {err("email")}
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        {err("password")}
      </div>
      <button className="btn w-full" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
      <p className="text-center text-sm text-slate-400">
        Already have an account? <Link className="font-semibold text-orange-300" href="/login">Log in</Link>
      </p>
    </form>
  );
}
