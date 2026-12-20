import { requireAccount } from "@/lib/session";
import { PageHeader, Notice } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/form-status";
import { appUrl } from "@/lib/url";
import { aiConfigured } from "@/lib/ai";
import { emailConfigured, smsConfigured } from "@/lib/messaging";
import { saveSettings, rotateApiKey } from "./actions";

export const metadata = { title: "Settings · Glowback" };

export default async function SettingsPage({ searchParams }: PageProps<"/dashboard/settings">) {
  const { business: b } = await requireAccount();
  const { welcome } = await searchParams;
  const integrations = [
    { name: "Email (Resend)", ok: emailConfigured() },
    { name: "Text messages (Twilio)", ok: smsConfigured() },
    { name: "AI reply drafts (Claude)", ok: aiConfigured() },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Your review links, message wording and AI reply style." />
      {welcome && (
        <Notice kind="success">
          Welcome to Glowback! Paste your Google review link below, then head to Customers to send your first request.
        </Notice>
      )}

      <ActionForm action={saveSettings} className="space-y-6">
        <section className="card space-y-4">
          <h2 className="font-semibold">Business</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">Business name</label>
              <input className="input" id="name" name="name" defaultValue={b.name} required />
            </div>
            <div>
              <label className="label" htmlFor="industry">Type</label>
              <select className="input" id="industry" name="industry" defaultValue={b.industry}>
                <option value="clinic">Clinic or healthcare practice</option>
                <option value="restaurant">Restaurant or café</option>
                <option value="other">Other local business</option>
              </select>
            </div>
          </div>
        </section>

        <section className="card space-y-4">
          <div>
            <h2 className="font-semibold">Where should customers post reviews?</h2>
            <p className="mt-1 text-sm text-slate-500">
              For Google, paste your &ldquo;Ask for reviews&rdquo; link from your Google Business Profile, or your Place ID.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="googleReviewUrl">Google review link or Place ID</label>
            <input className="input" id="googleReviewUrl" name="googleReviewUrl" defaultValue={b.googleReviewUrl ?? ""} placeholder="https://g.page/r/…/review" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="yelpUrl">Yelp page (optional)</label>
              <input className="input" id="yelpUrl" name="yelpUrl" defaultValue={b.yelpUrl ?? ""} placeholder="https://www.yelp.com/biz/…" />
            </div>
            <div>
              <label className="label" htmlFor="facebookUrl">Facebook page (optional)</label>
              <input className="input" id="facebookUrl" name="facebookUrl" defaultValue={b.facebookUrl ?? ""} placeholder="https://www.facebook.com/…/reviews" />
            </div>
          </div>
        </section>

        <section className="card space-y-4">
          <div>
            <h2 className="font-semibold">Request messages</h2>
            <p className="mt-1 text-sm text-slate-500">
              Placeholders: <code>{"{{first_name}}"}</code>, <code>{"{{name}}"}</code>, <code>{"{{business}}"}</code>, <code>{"{{link}}"}</code>. Texts always end with an opt-out line.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="smsTemplate">Text message</label>
            <textarea className="input" id="smsTemplate" name="smsTemplate" rows={2} defaultValue={b.smsTemplate} maxLength={320} />
          </div>
          <div>
            <label className="label" htmlFor="emailSubject">Email subject</label>
            <input className="input" id="emailSubject" name="emailSubject" defaultValue={b.emailSubject} />
          </div>
          <div>
            <label className="label" htmlFor="emailTemplate">Email body</label>
            <textarea className="input" id="emailTemplate" name="emailTemplate" rows={8} defaultValue={b.emailTemplate} />
          </div>
          <div className="max-w-xs">
            <label className="label" htmlFor="followUpDays">Send one reminder after (days, 0 = never)</label>
            <input className="input" id="followUpDays" name="followUpDays" type="number" min={0} max={14} defaultValue={b.followUpDays} />
            <p className="mt-1 text-xs text-slate-500">Only to customers who haven&apos;t opened the first message. Pro plan and trial.</p>
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-semibold">AI reply style</h2>
          <div>
            <label className="label" htmlFor="replyTone">How should replies sound?</label>
            <input className="input" id="replyTone" name="replyTone" defaultValue={b.replyTone} />
          </div>
          {b.industry === "clinic" && (
            <Notice>
              Because you&apos;re a healthcare practice, AI drafts never confirm that a reviewer is a patient or mention any detail of care, to help you stay HIPAA-compliant. Always read a draft before posting it.
            </Notice>
          )}
        </section>

        <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
      </ActionForm>

      <section className="card space-y-3">
        <h2 className="font-semibold">Connect your booking or POS system</h2>
        <p className="text-sm text-slate-500">
          Send a request automatically after each visit. Point Zapier, Make or your own system at this endpoint:
        </p>
        <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">{`POST ${appUrl()}/api/v1/customers
Authorization: Bearer ${b.apiKey}
Content-Type: application/json

{ "name": "Maria Lopez", "phone": "+15552013344", "email": "maria@example.com", "send_request": true }`}</pre>
        <ActionForm action={rotateApiKey} inlineMessage className="flex items-center gap-3">
          <SubmitButton className="btn-secondary btn-sm">Create a new API key</SubmitButton>
        </ActionForm>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Service connections</h2>
        <ul className="space-y-1 text-sm">
          {integrations.map((i) => (
            <li key={i.name} className="flex items-center gap-2">
              <span className={i.ok ? "text-emerald-600" : "text-amber-600"}>{i.ok ? "●" : "○"}</span>
              {i.name}: {i.ok ? "connected" : "not configured (set its keys in the server environment)"}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
