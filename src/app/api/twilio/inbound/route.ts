import twilio from "twilio";
import { eq } from "drizzle-orm";
import { db, customers } from "@/db";
import { appUrl } from "@/lib/url";

const STOP_WORDS = ["stop", "stopall", "unsubscribe", "cancel", "end", "quit", "optout", "revoke"];

/** Twilio inbound SMS webhook: marks customers as opted out when they reply STOP. */
export async function POST(req: Request) {
  const form = await req.formData();
  const params = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const signature = req.headers.get("x-twilio-signature") ?? "";
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token || !twilio.validateRequest(token, signature, `${appUrl()}/api/twilio/inbound`, params)) {
    return new Response("Forbidden", { status: 403 });
  }
  const word = (params.Body ?? "").trim().toLowerCase().replace(/\W/g, "");
  if (STOP_WORDS.includes(word) && params.From) {
    await db.update(customers).set({ optedOut: true }).where(eq(customers.phone, params.From));
  }
  // Twilio sends its own compliant STOP confirmation; reply with empty TwiML.
  return new Response("<Response></Response>", { headers: { "Content-Type": "text/xml" } });
}
