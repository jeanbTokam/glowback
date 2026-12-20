"use server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, businesses } from "@/db";
import { requireAccount } from "@/lib/session";
import { stripe, stripeConfigured, priceIdFor } from "@/lib/stripe";
import { appUrl } from "@/lib/url";
import type { ActionState } from "@/lib/action-state";

export async function startCheckout(_: ActionState, formData: FormData): Promise<ActionState> {
  const { user, business } = await requireAccount();
  if (!stripeConfigured()) return { message: "Billing isn't configured yet (set the Stripe keys on the server)." };
  const plan = formData.get("plan") === "pro" ? "pro" : "starter";

  let customerId = business.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe().customers.create({
      email: user.email,
      name: business.name,
      metadata: { businessId: business.id },
    });
    customerId = customer.id;
    await db.update(businesses).set({ stripeCustomerId: customerId }).where(eq(businesses.id, business.id));
  }

  // Already subscribed: send them to the portal to switch plans instead of creating a second subscription.
  if (business.stripeSubscriptionId && ["active", "trialing", "past_due"].includes(business.subscriptionStatus)) {
    const portal = await stripe().billingPortal.sessions.create({ customer: customerId, return_url: `${appUrl()}/dashboard/billing` });
    redirect(portal.url);
  }

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: business.id,
    line_items: [{ price: priceIdFor(plan), quantity: 1 }],
    subscription_data: { metadata: { businessId: business.id } },
    allow_promotion_codes: true,
    success_url: `${appUrl()}/dashboard/billing?success=1`,
    cancel_url: `${appUrl()}/dashboard/billing`,
  });
  redirect(session.url!);
}

export async function openPortal(_: ActionState): Promise<ActionState> {
  const { business } = await requireAccount();
  if (!stripeConfigured() || !business.stripeCustomerId) return { message: "No billing account yet." };
  const portal = await stripe().billingPortal.sessions.create({
    customer: business.stripeCustomerId,
    return_url: `${appUrl()}/dashboard/billing`,
  });
  redirect(portal.url);
}
