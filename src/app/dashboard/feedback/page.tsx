import { desc, eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, feedback } from "@/db";
import { requireAccount } from "@/lib/session";
import { PageHeader, EmptyState, Stars, formatDate } from "@/components/ui";

export const metadata = { title: "Private feedback · Glowback" };

async function toggleResolved(formData: FormData) {
  "use server";
  const { business } = await requireAccount();
  await db
    .update(feedback)
    .set({ resolved: formData.get("resolved") === "1" })
    .where(and(eq(feedback.id, String(formData.get("id"))), eq(feedback.businessId, business.id)));
  revalidatePath("/dashboard", "layout");
}

export default async function FeedbackPage() {
  const { business } = await requireAccount();
  const list = await db.select().from(feedback).where(eq(feedback.businessId, business.id)).orderBy(feedback.resolved, desc(feedback.createdAt)).limit(200);
  return (
    <div className="space-y-6">
      <PageHeader title="Private feedback" description="Notes customers sent only to you. Reach out quickly: a fast, personal fix often turns a 2-star experience into a loyal customer." />
      {list.length === 0 ? (
        <EmptyState title="No private feedback yet">When a customer sends a private note from their review link, it shows up here.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {list.map((f) => (
            <li key={f.id} className={`card ${f.resolved ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{f.customerName ?? "Customer"} <span className="ml-1 text-xs font-normal text-slate-400">{formatDate(f.createdAt)}</span></p>
                  <Stars rating={f.rating} size="text-sm" />
                </div>
                <form action={toggleResolved}>
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="resolved" value={f.resolved ? "0" : "1"} />
                  <button className="btn-secondary btn-sm">{f.resolved ? "Reopen" : "Mark resolved"}</button>
                </form>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{f.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
