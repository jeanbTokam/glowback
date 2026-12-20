import "server-only";
import { Resend } from "resend";
import twilio from "twilio";

export type SendResult = { ok: true; simulated: boolean } | { ok: false; error: string };

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}
export function smsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      (process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_MESSAGING_SERVICE_SID),
  );
}

/** Without provider keys, in development (or with MESSAGING_DRY_RUN=1), messages are printed to the server log instead of sent. */
const simulate = () => process.env.NODE_ENV !== "production" || process.env.MESSAGING_DRY_RUN === "1";

export async function sendEmail(opts: { to: string; subject: string; text: string; replyTo?: string }): Promise<SendResult> {
  if (!emailConfigured()) {
    if (!simulate()) return { ok: false, error: "Email isn't configured (RESEND_API_KEY / EMAIL_FROM)." };
    console.log(`\n[dev email] To: ${opts.to}\nSubject: ${opts.subject}\n\n${opts.text}\n`);
    return { ok: true, simulated: true };
  }
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    replyTo: opts.replyTo,
  });
  return error ? { ok: false, error: error.message } : { ok: true, simulated: false };
}

export async function sendSms(opts: { to: string; body: string }): Promise<SendResult> {
  if (!smsConfigured()) {
    if (!simulate()) return { ok: false, error: "SMS isn't configured (Twilio credentials)." };
    console.log(`\n[dev sms] To: ${opts.to}\n${opts.body}\n`);
    return { ok: true, simulated: true };
  }
  try {
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
      to: opts.to,
      body: opts.body,
      ...(process.env.TWILIO_MESSAGING_SERVICE_SID
        ? { messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID }
        : { from: process.env.TWILIO_FROM_NUMBER }),
    });
    return { ok: true, simulated: false };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "SMS failed" };
  }
}
