import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Business, Review } from "@/db/schema";

const MODEL = "claude-opus-5-5";

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

function systemPrompt(business: Pick<Business, "name" | "industry" | "replyTone">) {
  const rules = [
    `You write public replies to online reviews on behalf of "${business.name}".`,
    `Tone requested by the owner: ${business.replyTone}`,
    "Write only the reply text, ready to paste. No subject line, no quotes, no placeholders like [Name].",
    "Keep it to 2-4 sentences. Thank the reviewer by first name when one is given.",
    "For positive reviews, mention one specific thing they praised and invite them back.",
    "For negative or mixed reviews, apologize sincerely without being defensive, never argue about facts, and invite them to continue the conversation offline (by phone or email to the business), without inventing contact details.",
    "Never offer refunds, discounts or compensation, and never promise anything the owner hasn't approved.",
    "Never include personal details beyond the reviewer's first name.",
  ];
  if (business.industry === "clinic") {
    rules.push(
      "This is a healthcare provider. To protect patient privacy (HIPAA), never confirm or imply that the reviewer is or was a patient, and never mention appointments, treatments, conditions, visits or any detail of care, even if the reviewer did. Speak in general terms about the practice's standards instead.",
    );
  }
  return rules.join("\n");
}

function fallbackDraft(review: Pick<Review, "authorName" | "rating">, business: Pick<Business, "name">) {
  const first = review.authorName.split(/\s+/)[0];
  if (review.rating >= 4) {
    return `Thank you so much, ${first}! We're thrilled you had a great experience with ${business.name} and we look forward to seeing you again soon.`;
  }
  return `Hi ${first}, thank you for taking the time to share this. We're sorry we fell short of your expectations. We'd really like to make this right, so please reach out to our team directly so we can learn more.`;
}

/** Drafts a public reply to a review with Claude. Falls back to a template if no API key is set. */
export async function draftReviewReply(
  review: Pick<Review, "authorName" | "rating" | "text" | "source">,
  business: Pick<Business, "name" | "industry" | "replyTone">,
): Promise<{ text: string; usedAi: boolean }> {
  if (!aiConfigured()) return { text: fallbackDraft(review, business), usedAi: false };

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      output_config: { effort: "low" },
      // If the model declines, the API retries on a fallback model automatically.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: systemPrompt(business),
      messages: [
        {
          role: "user",
          content: `Write a reply to this ${review.source} review.\n\n<review>\nReviewer: ${review.authorName}\nRating: ${review.rating} out of 5\nText: ${review.text || "(no text, rating only)"}\n</review>`,
        },
      ],
    });
    if (response.stop_reason === "refusal") {
      return { text: fallbackDraft(review, business), usedAi: false };
    }
    const text = response.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    return text ? { text, usedAi: true } : { text: fallbackDraft(review, business), usedAi: false };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("[ai] Invalid Anthropic credentials");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("[ai] Rate limited by the Anthropic API");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`[ai] Anthropic API error ${error.status}:`, error.message);
    } else {
      console.error("[ai] Unexpected error", error);
    }
    return { text: fallbackDraft(review, business), usedAi: false };
  }
}
