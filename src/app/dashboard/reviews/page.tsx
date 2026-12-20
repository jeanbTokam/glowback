import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, reviews } from "@/db";
import { requireAccount } from "@/lib/session";
import { aiConfigured } from "@/lib/ai";
import { PageHeader, EmptyState, Stars, Notice, formatDate } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/form-status";
import { addReview, importReviews, draftReply, saveReply, deleteReview } from "./actions";
import { CopyButton } from "./copy-button";

export const metadata = { title: "Reviews · Glowback" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "new", label: "Needs reply" },
  { key: "drafted", label: "Drafted" },
  { key: "replied", label: "Replied" },
] as const;

export default async function ReviewsPage({ searchParams }: PageProps<"/dashboard/reviews">) {
  const { business } = await requireAccount();
  const { status = "all" } = (await searchParams) as { status?: string };
  const where =
    status === "new" || status === "drafted" || status === "replied"
      ? and(eq(reviews.businessId, business.id), eq(reviews.status, status))
      : eq(reviews.businessId, business.id);
  const list = await db.select().from(reviews).where(where).orderBy(desc(reviews.reviewDate)).limit(200);

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews" description="Keep every review in one place and reply in seconds with AI drafts." />
      {!aiConfigured() && (
        <Notice kind="warning">AI isn&apos;t connected yet (set ANTHROPIC_API_KEY on the server). Until then, drafts use a simple template.</Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <ActionForm action={addReview} className="card space-y-3" resetOnSuccess>
          <h2 className="font-semibold">Add a review</h2>
          <div className="grid grid-cols-3 gap-3">
            <input className="input col-span-2" name="authorName" placeholder="Reviewer name" />
            <select className="input" name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
          </div>
          <select className="input" name="source" defaultValue="google">
            <option value="google">Google</option>
            <option value="yelp">Yelp</option>
            <option value="facebook">Facebook</option>
            <option value="other">Other</option>
          </select>
          <textarea className="input" name="text" rows={3} placeholder="Paste the review text" />
          <SubmitButton pendingText="Adding…">Add review</SubmitButton>
        </ActionForm>
        <ActionForm action={importReviews} className="card space-y-3">
          <h2 className="font-semibold">Import reviews from CSV</h2>
          <p className="text-sm text-slate-500">Columns: <code>author</code>, <code>rating</code>, <code>text</code>, and optionally <code>source</code> and <code>date</code>.</p>
          <input className="input" type="file" name="file" accept=".csv,text/csv" />
          <SubmitButton className="btn-secondary" pendingText="Importing…">Import</SubmitButton>
        </ActionForm>
      </div>

      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "all" ? "/dashboard/reviews" : `/dashboard/reviews?status=${f.key}`}
            className={`rounded-full px-3 py-1 text-sm ${status === f.key ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState title="No reviews here yet" />
      ) : (
        <ul className="space-y-4">
          {list.map((r) => (
            <li key={r.id} className="card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {r.authorName} <span className="ml-1 text-xs font-normal capitalize text-slate-400">{r.source} · {formatDate(r.reviewDate)}</span>
                  </p>
                  <Stars rating={r.rating} />
                </div>
                <span
                  className={`badge ${
                    r.status === "replied" ? "bg-emerald-100 text-emerald-800" : r.status === "drafted" ? "bg-sky-100 text-sky-700" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {r.status === "replied" ? "Replied" : r.status === "drafted" ? "Draft ready" : "Needs reply"}
                </span>
              </div>
              <p className="whitespace-pre-line text-sm text-slate-700">{r.text || <em className="text-slate-400">Rating only, no text.</em>}</p>

              <ActionForm action={saveReply} className="space-y-2" key={`${r.id}-${r.aiDraft ?? ""}`}>
                <input type="hidden" name="id" value={r.id} />
                <textarea
                  className="input"
                  name="reply"
                  rows={3}
                  defaultValue={r.reply ?? r.aiDraft ?? ""}
                  placeholder="Your reply. Click “Draft reply with AI” to get a suggestion."
                />
                <div className="flex flex-wrap gap-2">
                  <SubmitButton className="btn btn-sm" pendingText="Saving…">Save &amp; mark replied</SubmitButton>
                  <CopyButton targetName="reply" />
                </div>
              </ActionForm>
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <ActionForm action={draftReply} inlineMessage className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="id" value={r.id} />
                  <SubmitButton className="btn-secondary btn-sm" pendingText="Drafting…">
                    ✨ {r.aiDraft ? "Redraft with AI" : "Draft reply with AI"}
                  </SubmitButton>
                </ActionForm>
                <ActionForm action={deleteReview} inlineMessage className="ml-auto">
                  <input type="hidden" name="id" value={r.id} />
                  <button className="text-xs text-slate-400 hover:text-rose-600">Delete</button>
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
