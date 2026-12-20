import { desc, eq, sql } from "drizzle-orm";
import { db, customers, reviewRequests } from "@/db";
import { requireAccount } from "@/lib/session";
import { PageHeader, EmptyState, formatDate } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/form-status";
import { addCustomer, importCustomers, sendToCustomer, sendToAllNew, deleteCustomers } from "./actions";

export const metadata = { title: "Customers · Glowback" };

export default async function CustomersPage() {
  const { business } = await requireAccount();
  const rows = await db
    .select({
      c: customers,
      requests: sql<number>`(select count(*) from ${reviewRequests} where ${reviewRequests.customerId} = ${customers.id})`,
      lastSent: sql<number | null>`(select max(${reviewRequests.sentAt}) from ${reviewRequests} where ${reviewRequests.customerId} = ${customers.id})`,
      lastRating: sql<number | null>`(select ${reviewRequests.rating} from ${reviewRequests} where ${reviewRequests.customerId} = ${customers.id} and ${reviewRequests.rating} is not null order by ${reviewRequests.createdAt} desc limit 1)`,
    })
    .from(customers)
    .where(eq(customers.businessId, business.id))
    .orderBy(desc(customers.createdAt))
    .limit(500);
  const neverAsked = rows.filter((r) => !r.requests && !r.c.optedOut).length;

  return (
    <div className="space-y-6">
      <PageHeader title="Customers" description="Add customers after a visit and ask them for a review by text or email.">
        <ActionForm action={sendToAllNew} className="flex items-center gap-3" inlineMessage>
          <SubmitButton pendingText="Sending…">Ask all new customers ({neverAsked})</SubmitButton>
        </ActionForm>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <ActionForm action={addCustomer} className="card space-y-3" resetOnSuccess>
          <h2 className="font-semibold">Add a customer</h2>
          <input className="input" name="name" placeholder="Full name" required />
          <div className="grid grid-cols-2 gap-3">
            <input className="input" name="email" type="email" placeholder="Email" />
            <input className="input" name="phone" type="tel" placeholder="Mobile number" />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" name="sendNow" defaultChecked className="accent-emerald-600" /> Send a review request now
          </label>
          <SubmitButton pendingText="Saving…">Add customer</SubmitButton>
        </ActionForm>

        <ActionForm action={importCustomers} className="card space-y-3">
          <h2 className="font-semibold">Import a CSV</h2>
          <p className="text-sm text-slate-500">
            Export from your booking, POS or practice software. Columns: <code>name</code> (or first/last name), <code>email</code>, <code>phone</code>. Duplicates are skipped.
          </p>
          <input className="input" type="file" name="file" accept=".csv,text/csv" />
          <textarea className="input font-mono text-xs" name="csv" rows={3} placeholder={"name,email,phone\nMaria Lopez,maria@example.com,555-201-3344"} />
          <SubmitButton className="btn-secondary" pendingText="Importing…">Import customers</SubmitButton>
        </ActionForm>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No customers yet">Add one above or import a CSV to get started.</EmptyState>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Last asked</th>
                <th className="px-4 py-3">Their rating</th>
                <th className="px-4 py-3 text-right">Ask for a review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ c, requests, lastSent, lastRating }) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">
                    {c.name}
                    {c.optedOut && <span className="badge ml-2 bg-slate-100 text-slate-500">Opted out</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    <div>{c.email}</div>
                    <div>{c.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{lastSent ? `${formatDate(new Date(lastSent * 1000))} (${requests}×)` : "Never"}</td>
                  <td className="px-4 py-3">{lastRating ? `${lastRating} ★` : "—"}</td>
                  <td className="px-4 py-3">
                    <ActionForm action={sendToCustomer} className="flex flex-wrap items-center justify-end gap-2" inlineMessage>
                      <input type="hidden" name="customerId" value={c.id} />
                      {c.phone && (
                        <button name="channel" value="sms" className="btn-secondary btn-sm" disabled={c.optedOut}>Text</button>
                      )}
                      {c.email && (
                        <button name="channel" value="email" className="btn-secondary btn-sm" disabled={c.optedOut}>Email</button>
                      )}
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 0 && (
        <details className="text-sm text-slate-500">
          <summary className="cursor-pointer">Delete customers</summary>
          <ActionForm action={deleteCustomers} className="card mt-2 space-y-2">
            <div className="max-h-48 space-y-1 overflow-y-auto">
              {rows.map(({ c }) => (
                <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="ids" value={c.id} /> {c.name}</label>
              ))}
            </div>
            <SubmitButton className="btn-secondary btn-sm">Delete selected</SubmitButton>
          </ActionForm>
        </details>
      )}
    </div>
  );
}
