import Link from "next/link";
import { Logo } from "@/components/ui";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";
import { getUserId } from "@/lib/session";

const steps = [
  { title: "Ask every customer", body: "After each visit, Glowback texts or emails a short, friendly review request. Import a CSV or connect your booking system through Zapier." },
  { title: "Happy customers post publicly", body: "One tap takes them straight to your Google, Yelp or Facebook review page. No searching, no friction." },
  { title: "Unhappy ones reach you first", body: "Anyone who had a bad time can send you a private note, so you can make it right while it still matters." },
  { title: "Reply to every review with AI", body: "Get a polished, on-brand reply draft for each review in one click. Healthcare mode keeps replies HIPAA-safe." },
];

const faqs = [
  { q: "Is this allowed by Google?", a: "Yes. Glowback asks every customer the same way and always shows the public review links, so you never filter out unhappy customers (Google and the FTC prohibit that practice, known as review gating)." },
  { q: "Do I need a credit card for the trial?", a: `No. You get ${TRIAL_DAYS} days and 50 review requests free. Pick a plan only if it's working for you.` },
  { q: "Will the AI post replies for me?", a: "No. Glowback drafts the reply and you approve it. Nothing is posted without you." },
  { q: "Does it work for clinics?", a: "Yes. In healthcare mode, AI drafts never confirm someone is a patient or mention any detail of care." },
];

export default async function Home() {
  const signedIn = Boolean(await getUserId());
  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <nav className="flex items-center gap-4 text-sm font-medium">
          <a href="#pricing" className="hidden text-slate-600 hover:text-slate-900 sm:inline">Pricing</a>
          {signedIn ? (
            <Link href="/dashboard" className="btn">Open dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="text-slate-600 hover:text-slate-900">Log in</Link>
              <Link href="/signup" className="btn">Start free trial</Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-4 pb-20 pt-16 text-center">
        <p className="mb-4 inline-block rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800">For clinics, restaurants and local businesses</p>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
          More 5-star reviews.<br />Fewer surprises.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
          Glowback asks every customer for a review by text or email, lets unhappy customers reach you privately, and drafts replies to your reviews with AI.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="btn px-6 py-3 text-base">Start your {TRIAL_DAYS}-day free trial</Link>
          <a href="#how" className="btn-secondary px-6 py-3 text-base">See how it works</a>
        </div>
        <p className="mt-3 text-sm text-slate-500">No credit card required. Set up in 5 minutes.</p>
      </section>

      <section id="how" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">How it works</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.title} className="card">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-center text-3xl font-bold">Simple pricing</h2>
          <p className="mt-2 text-center text-slate-600">Less than the cost of one lost customer a month.</p>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {(Object.keys(PLANS) as (keyof typeof PLANS)[]).map((k) => {
              const p = PLANS[k];
              return (
                <div key={k} className={`card flex flex-col ${k === "pro" ? "border-emerald-400 ring-1 ring-emerald-400" : ""}`}>
                  <p className="font-semibold">{p.name}{k === "pro" && <span className="badge ml-2 bg-emerald-100 text-emerald-800">Most popular</span>}</p>
                  <p className="mt-2"><span className="text-4xl font-bold">${p.price}</span><span className="text-slate-500"> /month</span></p>
                  <ul className="mt-6 flex-1 space-y-2 text-sm text-slate-600">
                    {p.features.map((f) => <li key={f}>✓ {f}</li>)}
                  </ul>
                  <Link href="/signup" className={`${k === "pro" ? "btn" : "btn-secondary"} mt-8`}>Start free trial</Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-center text-3xl font-bold">Questions</h2>
          <dl className="mt-10 space-y-6">
            {faqs.map((f) => (
              <div key={f.q} className="card">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-2 text-sm text-slate-600">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} Glowback
      </footer>
    </div>
  );
}
