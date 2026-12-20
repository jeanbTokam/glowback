import Link from "next/link";
import { and, avg, count, desc, eq, gte, isNotNull } from "drizzle-orm";
import { db, reviewRequests, reviews, feedback, customers } from "@/db";
import { requireAccount } from "@/lib/session";
import { daysAgo, monthlyLimit, startOfMonth } from "@/lib/plans";
import { PageHeader, Stars, Notice, formatDate } from "@/components/ui";

export const metadata = { title: "Overview · Glowback" };

export default async function Overview() {
  const { business } = await requireAccount();
  const b = business.id;
  const since = daysAgo(30);

  const [[sent], [opened], [clicked], [rated], [reviewStats], [unanswered], [openFeedback], [monthUsed], [customerCount], recent] =
    await Promise.all([
      db.select({ n: count() }).from(reviewRequests).where(and(eq(reviewRequests.businessId, b), gte(reviewRequests.createdAt, since), isNotNull(reviewRequests.sentAt))),
      db.select({ n: count() }).from(reviewRequests).where(and(eq(reviewRequests.businessId, b), gte(reviewRequests.createdAt, since), isNotNull(reviewRequests.openedAt))),
      db.select({ n: count() }).from(reviewRequests).where(and(eq(reviewRequests.businessId, b), gte(reviewRequests.createdAt, since), isNotNull(reviewRequests.clickedAt))),
      db.select({ avg: avg(reviewRequests.rating) }).from(reviewRequests).where(and(eq(reviewRequests.businessId, b), isNotNull(reviewRequests.rating))),
      db.select({ n: count(), avg: avg(reviews.rating) }).from(reviews).where(eq(reviews.businessId, b)),
      db.select({ n: count() }).from(reviews).where(and(eq(reviews.businessId, b), eq(reviews.status, "new"))),
      db.select({ n: count() }).from(feedback).where(and(eq(feedback.businessId, b), eq(feedback.resolved, false))),
      db.select({ n: count() }).from(reviewRequests).where(and(eq(reviewRequests.businessId, b), gte(reviewRequests.createdAt, startOfMonth()))),
      db.select({ n: count() }).from(customers).where(eq(customers.businessId, b)),
      db.select().from(reviews).where(eq(reviews.businessId, b)).orderBy(desc(reviews.reviewDate)).limit(5),
    ]);

  const pct = (n: number) => (sent.n ? `${Math.round((n / sent.n) * 100)}%` : "—");
  const stats = [
    { label: "Requests sent (30 days)", value: sent.n },
    { label: "Opened", value: pct(opened.n) },
    { label: "Went to a review site", value: pct(clicked.n) },
    { label: "Average customer rating", value: rated.avg ? Number(rated.avg).toFixed(1) : "—" },
  ];
  const setupMissing = !business.googleReviewUrl && !business.yelpUrl && !business.facebookUrl;

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome back`} description={`Here's how ${business.name} is doing.`}>
        <Link href="/dashboard/customers" className="btn">Send review requests</Link>
      </PageHeader>

      {setupMissing && (
        <Notice kind="warning">
          Add your Google review link in <Link className="font-semibold underline" href="/dashboard/settings">Settings</Link> so happy customers know where to post.
        </Notice>
      )}
      {customerCount.n === 0 && (
        <Notice>
          Get started by <Link className="font-semibold underline" href="/dashboard/customers">adding or importing customers</Link>, then send your first requests.
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-2 text-3xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-slate-500">Reviews tracked</p>
          <p className="mt-2 text-3xl font-bold">{reviewStats.n}</p>
          <p className="mt-1 text-sm text-slate-500">Average {reviewStats.avg ? Number(reviewStats.avg).toFixed(1) : "—"} ★</p>
        </div>
        <Link href="/dashboard/reviews?status=new" className="card p-5 hover:border-emerald-300">
          <p className="text-sm text-slate-500">Reviews waiting for a reply</p>
          <p className="mt-2 text-3xl font-bold">{unanswered.n}</p>
          <p className="mt-1 text-sm text-emerald-700">Draft replies with AI →</p>
        </Link>
        <Link href="/dashboard/feedback" className="card p-5 hover:border-emerald-300">
          <p className="text-sm text-slate-500">Open private feedback</p>
          <p className="mt-2 text-3xl font-bold">{openFeedback.n}</p>
          <p className="mt-1 text-sm text-emerald-700">Follow up before it goes public →</p>
        </Link>
      </div>

      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Latest reviews</h2>
          <span className="text-sm text-slate-500">{monthUsed.n} of {monthlyLimit(business)} requests used this month</span>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews yet. Add them from the Reviews page to draft replies.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{r.authorName} <span className="ml-1 text-xs capitalize text-slate-400">{r.source}</span></p>
                  <p className="truncate text-sm text-slate-500">{r.text || "(rating only)"}</p>
                </div>
                <div className="shrink-0 text-right">
                  <Stars rating={r.rating} size="text-sm" />
                  <p className="text-xs text-slate-400">{formatDate(r.reviewDate)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
