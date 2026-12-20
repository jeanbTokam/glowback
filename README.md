# Glowback: review and reputation SaaS for clinics and restaurants

Glowback asks every customer for a review by text or email, lets unhappy customers reach the business privately, and drafts replies to online reviews with Claude.

## What's in it

| Area | What it does |
|---|---|
| Sign up and log in | Email and password accounts, 14-day free trial (50 requests, no card) |
| Customers | Add one by one, import a CSV from any booking/POS/practice system (flexible headers, duplicate detection), or push them in through the API |
| Review requests | Text (Twilio) or email (Resend), one click per customer or "ask all new customers". Templates with `{{first_name}}`, `{{business}}`, `{{link}}`. Texts always carry "Reply STOP", emails an unsubscribe link |
| Customer review page (`/r/<token>`) | Mobile-first 1–5 star rating. 4–5 stars: big buttons to Google, Yelp, Facebook. 1–3 stars: a private note to the business, **and** the public links stay visible |
| Tracking | Sent, opened, rated, went to a review site, per request and as 30-day rates on the overview |
| Follow-ups | One reminder after N days to people who didn't open (Pro and trial), run by a daily job |
| Reviews inbox | Add or CSV-import reviews, one-click AI reply drafts in the owner's tone, edit, copy, mark replied |
| Healthcare mode | For clinics, AI drafts never confirm someone is a patient or mention care details (HIPAA) |
| Private feedback inbox | Unhappy customers' notes, with resolve/reopen |
| Billing | Stripe Checkout for Starter ($49) and Pro ($99), Customer Portal, webhook keeps plan and status in sync, plan limits enforced |
| Integrations API | `POST /api/v1/customers` with a per-business API key, for Zapier/Make/booking systems |
| STOP handling | Twilio inbound webhook marks customers opted out |

### Why there's no "review gating"
Sending only happy customers to Google is against Google's review policy and the FTC's rules, and can get reviews removed or the business fined. Glowback asks everyone the same way and always shows the public links. Unhappy customers simply also get an easy private channel, which is where most of them go.

## Stack
Next.js 16 (App Router, server actions) · TypeScript · Tailwind CSS 4 · Drizzle ORM on SQLite/libSQL (Turso in production) · Claude API (`claude-opus-5-5`) · Stripe · Resend · Twilio · Vitest + Playwright.

## Run it locally

```bash
cp .env.example .env.local     # fill what you have; everything is optional locally
npm install
npm run db:migrate             # creates local.db
npm run dev                    # http://localhost:3000
```

Without Resend/Twilio keys, messages are printed to the terminal instead of sent, so you can click the review links yourself. Without an Anthropic key, AI drafts fall back to a template.

Checks: `npm test` (unit tests), `npm run lint`, `npm run typecheck`, `npm run build`.

## Go live (about an hour)

1. **Database**: create a Turso database (Vercel Marketplace or turso.tech). The app reads `DATABASE_URL`/`DATABASE_AUTH_TOKEN` or the `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` the Vercel integration sets. On Vercel, migrations run automatically on every deploy (`vercel-build`).
2. **Deploy**: push to GitHub and import into Vercel (or any Node host). Set every variable from `.env.example`, with `APP_URL` as your domain and a random `SESSION_SECRET` and `CRON_SECRET`.
3. **Stripe**: create the product with two monthly prices, set the price IDs, add a webhook to `https://<domain>/api/stripe/webhook` for `checkout.session.completed` and `customer.subscription.created/updated/deleted`, and turn on the Customer Portal.
4. **Email**: verify your sending domain in Resend and set `EMAIL_FROM`.
5. **SMS**: in Twilio, buy a number, put it in a Messaging Service, and complete **A2P 10DLC registration** (required for US texting, takes days, start early). Point the service's inbound webhook to `https://<domain>/api/twilio/inbound`.
6. **AI**: set `ANTHROPIC_API_KEY` from the Claude Console.
7. **Follow-ups**: `vercel.json` schedules `/api/cron/follow-ups` daily. Elsewhere, call it daily with `Authorization: Bearer $CRON_SECRET`.

## Project layout

```
src/app/page.tsx                 landing page and pricing
src/app/(auth)/                  sign up, log in, log out
src/app/dashboard/               overview, customers, requests, reviews, feedback, settings, billing
src/app/r/[token]/               the customer's review page and click tracking
src/app/u/[token]/               unsubscribe
src/app/api/                     Stripe webhook, public API, follow-up job, Twilio inbound
src/lib/                         sending, AI drafts, plans, CSV parsing, session
src/db/schema.ts                 database tables (migrations in drizzle/)
```

## Good next steps
- Pull reviews automatically with the Google Business Profile API (needs Google's approval) and post replies from the app.
- Multiple locations per account and team members.
- Weekly email summary for owners.
