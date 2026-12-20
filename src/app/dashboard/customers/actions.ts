"use server";
import { and, eq, inArray, notExists } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, customers, reviewRequests } from "@/db";
import { requireAccount } from "@/lib/session";
import { normalizeEmail, normalizePhone, parseCustomersCsv } from "@/lib/csv";
import { sendReviewRequest } from "@/lib/requests";
import type { ActionState } from "@/lib/action-state";

export async function addCustomer(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!name) return { message: "Enter the customer's name." };
  if (!email && !phone) return { message: "Enter a valid email or phone number." };
  const [customer] = await db.insert(customers).values({ businessId: business.id, name, email, phone }).returning();

  let message = `Added ${name}.`;
  let ok = true;
  if (formData.get("sendNow") === "on") {
    const res = await sendReviewRequest(business, customer);
    message = `Added ${name}. ${res.message}`;
    ok = res.ok;
  }
  revalidatePath("/dashboard", "layout");
  return { ok, message };
}

export async function importCustomers(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const file = formData.get("file");
  let csv = String(formData.get("csv") ?? "");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2_000_000) return { message: "That file is too large (2 MB max)." };
    csv = await file.text();
  }
  if (!csv.trim()) return { message: "Choose a CSV file or paste CSV text." };
  const { rows, skipped } = parseCustomersCsv(csv);
  if (!rows.length) return { message: "No usable rows found. The CSV needs a name column and an email or phone column." };

  const existing = await db.select({ email: customers.email, phone: customers.phone }).from(customers).where(eq(customers.businessId, business.id));
  const seen = new Set(existing.flatMap((c) => [c.email, c.phone].filter(Boolean) as string[]));
  const fresh = rows.filter((r) => {
    const keys = [r.email, r.phone].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
  if (fresh.length) {
    await db.insert(customers).values(fresh.map((r) => ({ ...r, businessId: business.id })));
  }
  revalidatePath("/dashboard", "layout");
  const dupes = rows.length - fresh.length;
  return {
    ok: true,
    message: `Imported ${fresh.length} customer${fresh.length === 1 ? "" : "s"}.${dupes ? ` ${dupes} already existed.` : ""}${skipped ? ` ${skipped} row${skipped === 1 ? "" : "s"} skipped (missing name or contact).` : ""}`,
  };
}

export async function sendToCustomer(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const id = String(formData.get("customerId"));
  const channel = formData.get("channel") === "email" ? "email" : formData.get("channel") === "sms" ? "sms" : undefined;
  const customer = await db.query.customers.findFirst({ where: and(eq(customers.id, id), eq(customers.businessId, business.id)) });
  if (!customer) return { message: "Customer not found." };
  const res = await sendReviewRequest(business, customer, channel);
  revalidatePath("/dashboard", "layout");
  return res;
}

/** Sends a request to every customer who has never been asked and hasn't opted out. */
export async function sendToAllNew(_: ActionState): Promise<ActionState> {
  const { business } = await requireAccount();
  const pending = await db
    .select()
    .from(customers)
    .where(
      and(
        eq(customers.businessId, business.id),
        eq(customers.optedOut, false),
        notExists(db.select().from(reviewRequests).where(eq(reviewRequests.customerId, customers.id))),
      ),
    )
    .limit(500);
  if (!pending.length) return { message: "Everyone has already been asked." };
  let sent = 0;
  let firstError: string | undefined;
  for (const c of pending) {
    const res = await sendReviewRequest(business, c);
    if (res.ok) sent++;
    else {
      firstError ??= res.message;
      if (/limit|trial|subscription/i.test(res.message)) break;
    }
  }
  revalidatePath("/dashboard", "layout");
  return { ok: sent > 0, message: `Sent ${sent} of ${pending.length} requests.${firstError ? ` ${firstError}` : ""}` };
}

export async function deleteCustomers(_: ActionState, formData: FormData): Promise<ActionState> {
  const { business } = await requireAccount();
  const ids = formData.getAll("ids").map(String);
  if (!ids.length) return { message: "Nothing selected." };
  await db.delete(customers).where(and(eq(customers.businessId, business.id), inArray(customers.id, ids)));
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Deleted." };
}
