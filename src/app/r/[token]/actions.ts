"use server";
import { eq } from "drizzle-orm";
import { db, reviewRequests, customers, feedback } from "@/db";

async function findRequest(token: string) {
  return db.query.reviewRequests.findFirst({ where: eq(reviewRequests.token, token) });
}

export async function recordRating(token: string, rating: number) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false };
  const req = await findRequest(token);
  if (!req) return { ok: false };
  await db
    .update(reviewRequests)
    .set({ rating, status: req.status === "clicked" ? "clicked" : "rated", openedAt: req.openedAt ?? new Date() })
    .where(eq(reviewRequests.id, req.id));
  return { ok: true };
}

export async function submitFeedback(token: string, rating: number, message: string) {
  const text = message.trim().slice(0, 5000);
  if (!text) return { ok: false, error: "Please write a few words." };
  const req = await findRequest(token);
  if (!req) return { ok: false, error: "This link is no longer valid." };
  const customer = await db.query.customers.findFirst({ where: eq(customers.id, req.customerId) });
  // One private note per request: update it if they send again.
  const existing = await db.query.feedback.findFirst({ where: eq(feedback.requestId, req.id) });
  if (existing) {
    await db.update(feedback).set({ message: text, rating, resolved: false }).where(eq(feedback.id, existing.id));
  } else {
    await db.insert(feedback).values({
      businessId: req.businessId,
      requestId: req.id,
      customerName: customer?.name ?? null,
      rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : req.rating ?? 3,
      message: text,
    });
  }
  return { ok: true };
}
