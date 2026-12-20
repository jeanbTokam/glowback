export const DEFAULT_EMAIL_SUBJECT = "How was your visit to {{business}}?";
export const DEFAULT_EMAIL_TEMPLATE = `Hi {{first_name}},

Thank you for choosing {{business}}. We'd love to hear how it went. It takes less than a minute:

{{link}}

Your feedback helps us improve and helps others find us.

Thank you,
The {{business}} team`;
export const DEFAULT_SMS_TEMPLATE =
  "Hi {{first_name}}, thanks for visiting {{business}}! How did we do? {{link}} Reply STOP to opt out.";

export type TemplateVars = { name: string; business: string; link: string };

export function renderTemplate(template: string, vars: TemplateVars) {
  const firstName = vars.name.trim().split(/\s+/)[0] || "there";
  return template
    .replaceAll("{{first_name}}", firstName)
    .replaceAll("{{name}}", vars.name)
    .replaceAll("{{business}}", vars.business)
    .replaceAll("{{link}}", vars.link);
}

/** Makes sure an SMS always carries an opt-out instruction (TCPA/CTIA best practice). */
export function ensureSmsOptOut(text: string) {
  return /reply stop/i.test(text) ? text : `${text} Reply STOP to opt out.`;
}
