"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, reviews } from "@/db";
import { requireAccount } from "@/lib/session";
import { draftReviewReply } from "@/lib/ai";
import { parseReviewsCsv } from "@/lib/csv";
import type { ActionState } from "@/lib/action-state";

const SOURCES = ["google", "yelp", "facebook", "other"] as const;

export async function addReview(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const authorName = String(formData.get("authorName") ?? "").trim() || "Anonymous";
  const rating = Number(formData.get("rating"));
  const text = String(formData.get("text") ?? "").trim().slice(0, 5000);
  const sourceRaw = String(formData.get("source"));
  const source = (SOURCES as readonly string[]).includes(sourceRaw) ? (sourceRaw as (typeof SOURCES)[number]) : "other";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { message: "Pick a rating from 1 to 5." };
  await db.insert(reviews).values({ businessId: business.id, authorName, rating, text, source, reviewDate: new Date() });
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Review added. Click “Draft reply with AI” on it below." };
}

export async function importReviews(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const file = formData.get("file");
  let csv = String(formData.get("csv") ?? "");
  if (file instanceof File && file.size > 0) csv = await file.text();
  const { rows, skipped } = parseReviewsCsv(csv);
  if (!rows.length) return { message: "No usable rows. The CSV needs author, rating (1-5) and text columns." };
  await db.insert(reviews).values(rows.map((r) => ({ ...r, businessId: business.id })));
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Imported ${rows.length} review${rows.length === 1 ? "" : "s"}.${skipped ? ` Skipped ${skipped}.` : ""}` };
}

export async function draftReply(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const id = String(formData.get("id"));
  const review = await db.query.reviews.findFirst({ where: and(eq(reviews.id, id), eq(reviews.businessId, business.id)) });
  if (!review) return { message: "Review not found." };
  const { text, usedAi } = await draftReviewReply(review, business);
  await db
    .update(reviews)
    .set({ aiDraft: text, status: review.status === "replied" ? "replied" : "drafted" })
    .where(eq(reviews.id, review.id));
  revalidatePath("/dashboard/reviews");
  return { ok: true, message: usedAi ? "Draft ready. Edit it if you like, then post it." : "Template draft ready (AI isn't connected or was unavailable)." };
}

export async function saveReply(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const id = String(formData.get("id"));
  const reply = String(formData.get("reply") ?? "").trim();
  if (!reply) return { message: "Write a reply first." };
  await db
    .update(reviews)
    .set({ reply, status: "replied" })
    .where(and(eq(reviews.id, id), eq(reviews.businessId, business.id)));
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Marked as replied. Paste it on the review site if you haven't yet." };
}

export async function deleteReview(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  await db.delete(reviews).where(and(eq(reviews.id, String(formData.get("id"))), eq(reviews.businessId, business.id)));
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Deleted." };
}
