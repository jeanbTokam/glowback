import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, reviewRequests, businesses, customers } from "@/db";
import { ReviewFlow } from "./review-flow";

export const metadata = { title: "Share your experience", robots: { index: false } };

export default async function ReviewPage({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const req = await db.query.reviewRequests.findFirst({ where: eq(reviewRequests.token, token) });
  if (!req) notFound();
  const [business, customer] = await Promise.all([
    db.query.businesses.findFirst({ where: eq(businesses.id, req.businessId) }),
    db.query.customers.findFirst({ where: eq(customers.id, req.customerId) }),
  ]);
  if (!business) notFound();
  if (!req.openedAt) {
    await db
      .update(reviewRequests)
      .set({ openedAt: new Date(), status: req.status === "sent" ? "opened" : req.status })
      .where(eq(reviewRequests.id, req.id));
  }

  const sites = [
    business.googleReviewUrl && { key: "google", label: "Google" },
    business.yelpUrl && { key: "yelp", label: "Yelp" },
    business.facebookUrl && { key: "facebook", label: "Facebook" },
  ].filter(Boolean) as { key: string; label: string }[];

  return (
    <div className="flex flex-1 items-center justify-center bg-gradient-to-b from-emerald-50 to-white px-4 py-12">
      <div className="card w-full max-w-lg text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">{business.name}</p>
        <ReviewFlow
          token={token}
          firstName={customer?.name.split(/\s+/)[0] ?? ""}
          businessName={business.name}
          sites={sites}
          initialRating={req.rating}
        />
      </div>
    </div>
  );
}
