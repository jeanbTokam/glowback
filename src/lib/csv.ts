import Papa from "papaparse";

export type CustomerRow = { name: string; email: string | null; phone: string | null };

const pick = (row: Record<string, string>, keys: string[]) => {
  for (const [k, v] of Object.entries(row)) {
    if (keys.includes(k.trim().toLowerCase()) && v?.trim()) return v.trim();
  }
  return null;
};

export function normalizePhone(raw: string | null): string | null {
  if (!raw) return null;
  const hasPlus = raw.trim().startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return null;
  if (hasPlus) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`; // assume US/Canada
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return `+${digits}`;
}

export function normalizeEmail(raw: string | null): string | null {
  if (!raw) return null;
  const e = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

/** Parses a customer CSV with flexible headers (name / first name + last name, email, phone). */
export function parseCustomersCsv(csv: string): { rows: CustomerRow[]; skipped: number } {
  const parsed = Papa.parse<Record<string, string>>(csv.trim(), { header: true, skipEmptyLines: true });
  const rows: CustomerRow[] = [];
  let skipped = 0;
  for (const r of parsed.data) {
    const first = pick(r, ["first name", "first_name", "firstname"]);
    const last = pick(r, ["last name", "last_name", "lastname"]);
    const name = pick(r, ["name", "full name", "full_name", "customer", "patient"]) ?? [first, last].filter(Boolean).join(" ");
    const email = normalizeEmail(pick(r, ["email", "e-mail", "email address"]));
    const phone = normalizePhone(pick(r, ["phone", "mobile", "cell", "phone number", "telephone"]));
    if (!name || (!email && !phone)) {
      skipped++;
      continue;
    }
    rows.push({ name, email, phone });
  }
  return { rows, skipped };
}

export type ReviewRow = { authorName: string; rating: number; text: string; source: "google" | "yelp" | "facebook" | "other"; reviewDate: Date };

export function parseReviewsCsv(csv: string): { rows: ReviewRow[]; skipped: number } {
  const parsed = Papa.parse<Record<string, string>>(csv.trim(), { header: true, skipEmptyLines: true });
  const rows: ReviewRow[] = [];
  let skipped = 0;
  for (const r of parsed.data) {
    const authorName = pick(r, ["author", "name", "reviewer", "author name"]) ?? "Anonymous";
    const rating = Number(pick(r, ["rating", "stars", "star rating"]));
    const text = pick(r, ["text", "review", "comment", "content"]) ?? "";
    const src = (pick(r, ["source", "site", "platform"]) ?? "google").toLowerCase();
    const source = (["google", "yelp", "facebook"].includes(src) ? src : "other") as ReviewRow["source"];
    const dateRaw = pick(r, ["date", "review date", "created"]);
    const reviewDate = dateRaw && !isNaN(Date.parse(dateRaw)) ? new Date(dateRaw) : new Date();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      skipped++;
      continue;
    }
    rows.push({ authorName, rating, text, source, reviewDate });
  }
  return { rows, skipped };
}
