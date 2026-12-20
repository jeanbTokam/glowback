"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, businesses } from "@/db";
import { requireAccount } from "@/lib/session";
import { safeHttpUrl, toGoogleReviewUrl } from "@/lib/url";
import type { ActionState } from "@/lib/action-state";

const schema = z.object({
  name: z.string().trim().min(1, "Business name is required").max(120),
  industry: z.enum(["clinic", "restaurant", "other"]),
  googleReviewUrl: z.string().trim().max(500),
  yelpUrl: z.string().trim().max(500),
  facebookUrl: z.string().trim().max(500),
  replyTone: z.string().trim().min(1).max(300),
  emailSubject: z.string().trim().min(1).max(200),
  emailTemplate: z.string().trim().min(1).max(3000).refine((t) => t.includes("{{link}}"), "The email must include {{link}}"),
  smsTemplate: z.string().trim().min(1).max(320).refine((t) => t.includes("{{link}}"), "The text message must include {{link}}"),
  followUpDays: z.coerce.number().int().min(0).max(14),
});

export async function saveSettings(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  const d = parsed.data;
  const google = d.googleReviewUrl ? toGoogleReviewUrl(d.googleReviewUrl) : null;
  if (d.googleReviewUrl && !google) return { message: "The Google link must be a full https:// URL or a Google Place ID." };
  const yelp = d.yelpUrl ? safeHttpUrl(d.yelpUrl) : null;
  const facebook = d.facebookUrl ? safeHttpUrl(d.facebookUrl) : null;
  if ((d.yelpUrl && !yelp) || (d.facebookUrl && !facebook)) return { message: "Review links must be full https:// URLs." };

  await db
    .update(businesses)
    .set({ ...d, googleReviewUrl: google, yelpUrl: yelp, facebookUrl: facebook })
    .where(eq(businesses.id, business.id));
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function rotateApiKey(_: ActionState): Promise<ActionState> {
  const { business } = await requireAccount();
  await db.update(businesses).set({ apiKey: `gb_${crypto.randomUUID().replaceAll("-", "")}` }).where(eq(businesses.id, business.id));
  revalidatePath("/dashboard/settings");
  return { ok: true, message: "New API key created. Update any integrations that used the old one." };
}
