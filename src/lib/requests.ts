import "server-only";
import { and, count, eq, gte, isNull, lte, inArray } from "drizzle-orm";
import { db, reviewRequests, customers, businesses, type Business, type Customer } from "@/db";
import { renderTemplate, ensureSmsOptOut } from "./templates";
import { sendEmail, sendSms } from "./messaging";
import { accountStatus, monthlyLimit, startOfMonth } from "./plans";
import { appUrl } from "./url";

export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Buffer.from(bytes).toString("base64url");
}

export async function requestsThisMonth(businessId: string) {
  const [row] = await db
    .select({ n: count() })
    .from(reviewRequests)
    .where(and(eq(reviewRequests.businessId, businessId), gte(reviewRequests.createdAt, startOfMonth())));
  return row?.n ?? 0;
}

export type SendOutcome = { ok: boolean; message: string };

/** Picks a channel: the preferred one if the customer has it, otherwise whichever they have. */
function chooseChannel(c: Customer, preferred?: "email" | "sms"): "email" | "sms" | null {
  if (preferred === "sms" && c.phone) return "sms";
  if (preferred === "email" && c.email) return "email";
  if (c.phone) return "sms";
  if (c.email) return "email";
  return null;
}

async function deliver(business: Business, customer: Customer, channel: "email" | "sms", token: string, isFollowUp = false) {
  const link = `${appUrl()}/r/${token}`;
  const vars = { name: customer.name, business: business.name, link };
  if (channel === "email") {
    const unsubscribe = `${appUrl()}/u/${token}`;
    const body = `${renderTemplate(business.emailTemplate, vars)}\n\n—\nDon't want these emails? Unsubscribe: ${unsubscribe}`;
    const subject = renderTemplate(business.emailSubject, vars);
    return sendEmail({ to: customer.email!, subject: isFollowUp ? `Reminder: ${subject}` : subject, text: body });
  }
  return sendSms({ to: customer.phone!, body: ensureSmsOptOut(renderTemplate(business.smsTemplate, vars)) });
}

/** Creates a review request for one customer and sends it. Enforces plan status and monthly limits. */
export async function sendReviewRequest(
  business: Business,
  customer: Customer,
  preferred?: "email" | "sms",
): Promise<SendOutcome> {
  const status = accountStatus(business);
  if (!status.active) return { ok: false, message: status.reason! };
  if (customer.optedOut) return { ok: false, message: `${customer.name} has opted out of messages.` };
  if ((await requestsThisMonth(business.id)) >= monthlyLimit(business)) {
    return { ok: false, message: "You've reached this month's request limit for your plan." };
  }
  const channel = chooseChannel(customer, preferred);
  if (!channel) return { ok: false, message: `${customer.name} has no email or phone number.` };

  const token = newToken();
  const result = await deliver(business, customer, channel, token);
  await db.insert(reviewRequests).values({
    businessId: business.id,
    customerId: customer.id,
    token,
    channel,
    status: result.ok ? "sent" : "failed",
    error: result.ok ? null : result.error,
    sentAt: result.ok ? new Date() : null,
  });
  if (!result.ok) return { ok: false, message: `Couldn't send to ${customer.name}: ${result.error}` };
  return {
    ok: true,
    message: `Sent ${channel === "sms" ? "a text" : "an email"} to ${customer.name}${result.simulated ? " (dev mode: printed to the server log)" : ""}.`,
  };
}

/**
 * Sends one reminder to customers who haven't opened their request after the business's
 * follow-up delay. Run this daily from a scheduler (see README).
 */
export async function sendFollowUps(now = new Date()) {
  const pending = await db
    .select()
    .from(reviewRequests)
    .where(
      and(
        eq(reviewRequests.status, "sent"),
        isNull(reviewRequests.followUpSentAt),
        lte(reviewRequests.sentAt, new Date(now.getTime() - 24 * 3600 * 1000)),
      ),
    );
  if (!pending.length) return { checked: 0, sent: 0 };

  const bizIds = [...new Set(pending.map((r) => r.businessId))];
  const custIds = [...new Set(pending.map((r) => r.customerId))];
  const bizList = await db.select().from(businesses).where(inArray(businesses.id, bizIds));
  const custList = await db.select().from(customers).where(inArray(customers.id, custIds));
  const bizById = new Map(bizList.map((b) => [b.id, b]));
  const custById = new Map(custList.map((c) => [c.id, c]));

  let sent = 0;
  for (const r of pending) {
    const b = bizById.get(r.businessId);
    const c = custById.get(r.customerId);
    if (!b || !c || !r.sentAt) continue;
    if (b.plan === "starter" || b.followUpDays <= 0 || !accountStatus(b, now).active) continue;
    if (now.getTime() - r.sentAt.getTime() < b.followUpDays * 24 * 3600 * 1000) continue;
    if (c.optedOut) continue;
    const res = await deliver(b, c, r.channel, r.token, true);
    await db.update(reviewRequests).set({ followUpSentAt: now }).where(eq(reviewRequests.id, r.id));
    if (res.ok) sent++;
  }
  return { checked: pending.length, sent };
}
