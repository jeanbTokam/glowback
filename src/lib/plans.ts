import type { Business } from "@/db/schema";

export const PLANS = {
  starter: {
    name: "Starter",
    price: 49,
    monthlyRequests: 300,
    features: ["300 review requests a month", "Email and SMS", "AI reply drafts", "Private feedback inbox"],
  },
  pro: {
    name: "Pro",
    price: 99,
    monthlyRequests: 2000,
    features: [
      "2,000 review requests a month",
      "Everything in Starter",
      "Automatic follow-up reminders",
      "API and Zapier integration",
    ],
  },
} as const;

export const TRIAL_DAYS = 14;
export const TRIAL_REQUESTS = 50;

export type PlanKey = keyof typeof PLANS;

export function monthlyLimit(b: Pick<Business, "plan">) {
  return b.plan === "trial" ? TRIAL_REQUESTS : PLANS[b.plan].monthlyRequests;
}

/** Whether the business may send review requests right now. */
export function accountStatus(
  b: Pick<Business, "plan" | "subscriptionStatus" | "trialEndsAt">,
  now = new Date(),
): { active: boolean; reason?: string } {
  if (b.plan === "trial") {
    return b.trialEndsAt > now
      ? { active: true }
      : { active: false, reason: "Your free trial has ended. Choose a plan to keep sending requests." };
  }
  if (["active", "trialing"].includes(b.subscriptionStatus)) return { active: true };
  return { active: false, reason: "Your subscription isn't active. Update billing to keep sending requests." };
}

export function startOfMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function daysAgo(n: number) {
  return new Date(Date.now() - n * 86400000);
}

export function daysUntil(d: Date) {
  return Math.max(0, Math.ceil((d.getTime() - Date.now()) / 86400000));
}
