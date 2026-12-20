import Link from "next/link";
import { and, count, eq } from "drizzle-orm";
import { db, feedback } from "@/db";
import { requireAccount } from "@/lib/session";
import { accountStatus, daysUntil } from "@/lib/plans";
import { Logo } from "@/components/ui";
import { logout } from "../(auth)/actions";
import { Nav } from "./nav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, business } = await requireAccount();
  const [open] = await db
    .select({ n: count() })
    .from(feedback)
    .where(and(eq(feedback.businessId, business.id), eq(feedback.resolved, false)));
  const status = accountStatus(business);
  const trialDaysLeft = daysUntil(business.trialEndsAt);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-slate-500 sm:inline">{business.name} · {user.email}</span>
            <form action={logout}>
              <button className="text-slate-600 hover:text-slate-900">Log out</button>
            </form>
          </div>
        </div>
      </header>
      {business.plan === "trial" && (
        <div className={`${status.active ? "bg-emerald-600" : "bg-rose-600"} px-4 py-2 text-center text-sm text-white`}>
          {status.active ? `Free trial: ${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"} left.` : status.reason}{" "}
          <Link href="/dashboard/billing" className="font-semibold underline">Choose a plan</Link>
        </div>
      )}
      {business.plan !== "trial" && !status.active && (
        <div className="bg-rose-600 px-4 py-2 text-center text-sm text-white">
          {status.reason} <Link href="/dashboard/billing" className="font-semibold underline">Go to billing</Link>
        </div>
      )}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 md:flex-row">
        <aside className="md:w-52 md:shrink-0">
          <Nav feedbackCount={open?.n ?? 0} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
