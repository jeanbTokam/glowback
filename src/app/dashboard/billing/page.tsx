import { requireAccount } from "@/lib/session";
import { PLANS, monthlyLimit, accountStatus } from "@/lib/plans";
import { requestsThisMonth } from "@/lib/requests";
import { stripeConfigured } from "@/lib/stripe";
import { PageHeader, Notice, formatDate } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/form-status";
import { startCheckout, openPortal } from "./actions";

export const metadata = { title: "Billing · Glowback" };

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/billing">) {
  const { business } = await requireAccount();
  const { success } = await searchParams;
  const used = await requestsThisMonth(business.id);
  const status = accountStatus(business);

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" description="Simple monthly plans. Cancel any time." />
      {success && <Notice kind="success">Thanks! Your subscription is being activated. It can take a few seconds to show here.</Notice>}
      {!stripeConfigured() && <Notice kind="warning">Stripe isn&apos;t configured on this server yet, so checkout is disabled.</Notice>}

      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Current plan</p>
          <p className="text-xl font-bold">
            {business.plan === "trial" ? "Free trial" : PLANS[business.plan].name}{" "}
            <span className={`badge ml-1 ${status.active ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>
              {business.plan === "trial" ? (status.active ? `ends ${formatDate(business.trialEndsAt)}` : "ended") : business.subscriptionStatus}
            </span>
          </p>
          <p className="mt-1 text-sm text-slate-500">{used} of {monthlyLimit(business)} review requests used this month</p>
        </div>
        {business.stripeCustomerId && (
          <ActionForm action={openPortal} inlineMessage className="flex items-center gap-3">
            <SubmitButton className="btn-secondary" pendingText="Opening…">Manage billing &amp; invoices</SubmitButton>
          </ActionForm>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(Object.keys(PLANS) as (keyof typeof PLANS)[]).map((key) => {
          const p = PLANS[key];
          const current = business.plan === key && status.active;
          return (
            <ActionForm key={key} action={startCheckout} className={`card flex flex-col ${key === "pro" ? "border-emerald-400 ring-1 ring-emerald-400" : ""}`}>
              <input type="hidden" name="plan" value={key} />
              <p className="font-semibold">{p.name}</p>
              <p className="mt-2"><span className="text-4xl font-bold">${p.price}</span><span className="text-slate-500"> /month</span></p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
                {p.features.map((f) => <li key={f}>✓ {f}</li>)}
              </ul>
              <div className="mt-6">
                {current ? (
                  <p className="text-sm font-semibold text-emerald-700">Your current plan</p>
                ) : (
                  <SubmitButton className={key === "pro" ? "btn w-full" : "btn-secondary w-full"} pendingText="Redirecting…">
                    {business.plan === "trial" || !status.active ? `Choose ${p.name}` : `Switch to ${p.name}`}
                  </SubmitButton>
                )}
              </div>
            </ActionForm>
          );
        })}
      </div>
    </div>
  );
}
