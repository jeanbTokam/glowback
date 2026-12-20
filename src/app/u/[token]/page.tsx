import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, reviewRequests, customers, businesses } from "@/db";

export const metadata = { title: "Unsubscribe", robots: { index: false } };

async function load(token: string) {
  const req = await db.query.reviewRequests.findFirst({ where: eq(reviewRequests.token, token) });
  if (!req) return null;
  const business = await db.query.businesses.findFirst({ where: eq(businesses.id, req.businessId) });
  const customer = await db.query.customers.findFirst({ where: eq(customers.id, req.customerId) });
  return { req, business, customer };
}

export default async function Unsubscribe({ params, searchParams }: PageProps<"/u/[token]">) {
  const { token } = await params;
  const { done } = await searchParams;
  const data = await load(token);
  if (!data?.customer) notFound();

  async function optOut() {
    "use server";
    const d = await load(token);
    if (d?.customer) await db.update(customers).set({ optedOut: true }).where(eq(customers.id, d.customer.id));
    const { redirect } = await import("next/navigation");
    redirect(`/u/${token}?done=1`);
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="card w-full max-w-md text-center">
        {done || data.customer.optedOut ? (
          <p>You won&apos;t receive any more review requests from {data.business?.name}.</p>
        ) : (
          <form action={optOut} className="space-y-4">
            <p>Stop receiving review requests from {data.business?.name}?</p>
            <button className="btn">Unsubscribe</button>
          </form>
        )}
      </div>
    </div>
  );
}
