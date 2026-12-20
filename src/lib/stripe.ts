import "server-only";
import Stripe from "stripe";
import type { PlanKey } from "./plans";

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_STARTER && process.env.STRIPE_PRICE_PRO);
}

let _stripe: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  _stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return _stripe;
}

export function priceIdFor(plan: PlanKey) {
  return plan === "pro" ? process.env.STRIPE_PRICE_PRO! : process.env.STRIPE_PRICE_STARTER!;
}

export function planForPrice(priceId: string | undefined | null): PlanKey | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_PRO) return "pro";
  if (priceId === process.env.STRIPE_PRICE_STARTER) return "starter";
  return null;
}
