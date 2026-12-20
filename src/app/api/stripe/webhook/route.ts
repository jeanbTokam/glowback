import type Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db, businesses } from "@/db";
import { stripe, planForPrice } from "@/lib/stripe";

async function syncSubscription(sub: Stripe.Subscription) {
  const businessId = sub.metadata?.businessId;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const plan = planForPrice(sub.items.data[0]?.price.id);
  const where = businessId ? eq(businesses.id, businessId) : eq(businesses.stripeCustomerId, customerId);
  const ended = sub.status === "canceled" || sub.status === "incomplete_expired";
  await db
    .update(businesses)
    .set({
      stripeCustomerId: customerId,
      stripeSubscriptionId: ended ? null : sub.id,
      subscriptionStatus: sub.status,
      ...(plan && !ended ? { plan } : {}),
    })
    .where(where);
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch (e) {
    return new Response(`Invalid signature: ${e instanceof Error ? e.message : ""}`, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode === "subscription" && session.subscription) {
        const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
        await syncSubscription(await stripe().subscriptions.retrieve(subId));
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object);
      break;
  }
  return Response.json({ received: true });
}
