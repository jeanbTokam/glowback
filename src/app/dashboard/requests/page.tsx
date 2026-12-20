import { desc, eq } from "drizzle-orm";
import { db, customers, reviewRequests } from "@/db";
import { requireAccount } from "@/lib/session";
import { PageHeader, EmptyState, formatDate } from "@/components/ui";

export const metadata = { title: "Requests · Glowback" };

const STATUS: Record<string, { label: string; cls: string }> = {
  sent: { label: "Sent", cls: "bg-slate-100 text-slate-600" },
  failed: { label: "Failed", cls: "bg-rose-100 text-rose-700" },
  opened: { label: "Opened", cls: "bg-sky-100 text-sky-700" },
  rated: { label: "Rated", cls: "bg-amber-100 text-amber-800" },
  clicked: { label: "Went to review site", cls: "bg-emerald-100 text-emerald-800" },
};

export default async function RequestsPage() {
  const { business } = await requireAccount();
  const rows = await db
    .select({ r: reviewRequests, name: customers.name })
    .from(reviewRequests)
    .innerJoin(customers, eq(customers.id, reviewRequests.customerId))
    .where(eq(reviewRequests.businessId, business.id))
    .orderBy(desc(reviewRequests.createdAt))
    .limit(300);

  return (
    <div>
      <PageHeader title="Review requests" description="Every request you've sent and how far each customer got." />
      {rows.length === 0 ? (
        <EmptyState title="No requests sent yet">Send your first one from the Customers page.</EmptyState>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Sent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Reminder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ r, name }) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">{name}</td>
                  <td className="px-4 py-3 text-slate-500">{r.channel === "sms" ? "Text" : "Email"}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(r.sentAt ?? r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS[r.status].cls}`} title={r.error ?? undefined}>
                      {STATUS[r.status].label}
                      {r.clickedSite ? ` (${r.clickedSite})` : ""}
                    </span>
                    {r.error && <p className="mt-1 max-w-xs text-xs text-rose-600">{r.error}</p>}
                  </td>
                  <td className="px-4 py-3">{r.rating ? `${r.rating} ★` : "—"}</td>
                  <td className="px-4 py-3 text-slate-500">{r.followUpSentAt ? formatDate(r.followUpSentAt) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
