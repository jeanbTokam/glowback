import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, businesses, customers } from "@/db";
import { normalizeEmail, normalizePhone } from "@/lib/csv";
import { sendReviewRequest } from "@/lib/requests";

const body = z.object({
  name: z.string().trim().min(1),
  email: z.string().optional(),
  phone: z.string().optional(),
  send_request: z.boolean().optional().default(true),
  channel: z.enum(["email", "sms"]).optional(),
});

/** Adds a customer (and optionally sends a review request). For Zapier, booking and POS integrations. */
export async function POST(req: Request) {
  const key = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!key) return Response.json({ error: "Missing API key" }, { status: 401 });
  const business = await db.query.businesses.findFirst({ where: eq(businesses.apiKey, key) });
  if (!business) return Response.json({ error: "Invalid API key" }, { status: 401 });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Body must include name and an email or phone" }, { status: 400 });
  const email = normalizeEmail(parsed.data.email ?? null);
  const phone = normalizePhone(parsed.data.phone ?? null);
  if (!email && !phone) return Response.json({ error: "A valid email or phone is required" }, { status: 400 });

  // Reuse the customer if we already know them.
  const existing = (await db.select().from(customers).where(eq(customers.businessId, business.id))).find(
    (c) => (email && c.email === email) || (phone && c.phone === phone),
  );
  const customer =
    existing ?? (await db.insert(customers).values({ businessId: business.id, name: parsed.data.name, email, phone }).returning())[0];

  let request: { ok: boolean; message: string } | null = null;
  if (parsed.data.send_request) request = await sendReviewRequest(business, customer, parsed.data.channel);
  return Response.json({ customer_id: customer.id, created: !existing, request }, { status: existing ? 200 : 201 });
}
