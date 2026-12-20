export function appUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.APP_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}

/** Accepts a Google Place ID or any https URL and returns a "write a review" URL. */
export function toGoogleReviewUrl(input: string | null | undefined): string | null {
  const v = input?.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[A-Za-z0-9_-]{20,}$/.test(v)) return `https://search.google.com/local/writereview?placeid=${v}`;
  return null;
}

export function safeHttpUrl(input: string | null | undefined): string | null {
  const v = input?.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
