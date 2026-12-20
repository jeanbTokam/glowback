"use client";
import { useActionState } from "react";
import Link from "next/link";
import { signup } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const err = (k: string) => state?.errors?.[k] && <p className="mt-1 text-xs text-rose-600">{state.errors[k]}</p>;
  return (
    <form action={action} className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Start your 14-day free trial</h1>
        <p className="mt-1 text-sm text-slate-500">No credit card needed.</p>
      </div>
      <div>
        <label className="label" htmlFor="name">Your name</label>
        <input className="input" id="name" name="name" autoComplete="name" required />
        {err("name")}
      </div>
      <div>
        <label className="label" htmlFor="businessName">Business name</label>
        <input className="input" id="businessName" name="businessName" required />
        {err("businessName")}
      </div>
      <div>
        <label className="label" htmlFor="industry">Type of business</label>
        <select className="input" id="industry" name="industry" defaultValue="clinic">
          <option value="clinic">Clinic or healthcare practice</option>
          <option value="restaurant">Restaurant or café</option>
          <option value="other">Other local business</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="email">Work email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        {err("email")}
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        {err("password")}
      </div>
      <button className="btn w-full" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
      <p className="text-center text-sm text-slate-500">
        Already have an account? <Link className="font-semibold text-emerald-700" href="/login">Log in</Link>
      </p>
    </form>
  );
}
