"use server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, users, businesses } from "@/db";
import { createSession, deleteSession } from "@/lib/session";
import { DEFAULT_EMAIL_SUBJECT, DEFAULT_EMAIL_TEMPLATE, DEFAULT_SMS_TEMPLATE } from "@/lib/templates";
import { TRIAL_DAYS } from "@/lib/plans";
import type { ActionState } from "@/lib/action-state";

const signupSchema = z.object({
  name: z.string().trim().min(1, "Enter your name"),
  businessName: z.string().trim().min(1, "Enter your business name"),
  industry: z.enum(["clinic", "restaurant", "other"]),
  email: z.email("Enter a valid email").transform((e) => e.toLowerCase()),
  password: z.string().min(8, "Use at least 8 characters"),
});

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0])] ??= issue.message;
  return out;
}

export async function signup(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { name, businessName, industry, email, password } = parsed.data;

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return { errors: { email: "An account with this email already exists" } };

  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash: await bcrypt.hash(password, 10) })
    .returning();
  await db.insert(businesses).values({
    ownerId: user.id,
    name: businessName,
    industry,
    emailSubject: DEFAULT_EMAIL_SUBJECT,
    emailTemplate: DEFAULT_EMAIL_TEMPLATE,
    smsTemplate: DEFAULT_SMS_TEMPLATE,
    apiKey: `gb_${crypto.randomUUID().replaceAll("-", "")}`,
    trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 24 * 3600 * 1000),
  });
  await createSession(user.id);
  redirect("/dashboard/settings?welcome=1");
}

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = email ? await db.query.users.findFirst({ where: eq(users.email, email) }) : undefined;
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { message: "Email or password is incorrect." };
  }
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
