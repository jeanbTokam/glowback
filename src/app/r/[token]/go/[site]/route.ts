import { eq } from "drizzle-orm";
import { db, reviewRequests, businesses } from "@/db";

/** Records that the customer went to a review site, then sends them there. */
export async function GET(_req: Request, ctx: RouteContext<"/r/[token]/go/[site]">) {
  const { token, site } = await ctx.params;
  const req = await db.query.reviewRequests.findFirst({ where: eq(reviewRequests.token, token) });
  if (!req) return new Response("Not found", { status: 404 });
  const business = await db.query.businesses.findFirst({ where: eq(businesses.id, req.businessId) });
  const url = { google: business?.googleReviewUrl, yelp: business?.yelpUrl, facebook: business?.facebookUrl }[site];
  if (!url) return new Response("Not found", { status: 404 });
  await db
    .update(reviewRequests)
    .set({ status: "clicked", clickedSite: site, clickedAt: req.clickedAt ?? new Date(), openedAt: req.openedAt ?? new Date() })
    .where(eq(reviewRequests.id, req.id));
  return Response.redirect(url, 302);
}
