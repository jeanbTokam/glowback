import { describe, expect, it } from "vitest";
import { parseCustomersCsv, parseReviewsCsv, normalizePhone } from "../src/lib/csv";
import { renderTemplate, ensureSmsOptOut, DEFAULT_SMS_TEMPLATE } from "../src/lib/templates";
import { accountStatus, monthlyLimit } from "../src/lib/plans";
import { toGoogleReviewUrl, safeHttpUrl } from "../src/lib/url";

describe("customer CSV import", () => {
  it("accepts flexible headers and normalizes contacts", () => {
    const { rows, skipped } = parseCustomersCsv(
      "First Name,Last Name,Email,Mobile\nMaria,Lopez,MARIA@Example.com,(555) 201-3344\nNo,Contact,,\n",
    );
    expect(rows).toEqual([{ name: "Maria Lopez", email: "maria@example.com", phone: "+15552013344" }]);
    expect(skipped).toBe(1);
  });
  it("keeps international numbers", () => {
    expect(normalizePhone("+44 20 7946 0958")).toBe("+442079460958");
    expect(normalizePhone("123")).toBeNull();
  });
});

describe("review CSV import", () => {
  it("parses ratings and rejects invalid ones", () => {
    const { rows, skipped } = parseReviewsCsv("author,rating,text,source\nAnn,5,Great!,Yelp\nBob,9,??,google\n");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ authorName: "Ann", rating: 5, source: "yelp" });
    expect(skipped).toBe(1);
  });
});

describe("templates", () => {
  it("fills placeholders", () => {
    const out = renderTemplate(DEFAULT_SMS_TEMPLATE, { name: "Maria Lopez", business: "Sunny Dental", link: "https://x/r/abc" });
    expect(out).toBe("Hi Maria, thanks for visiting Sunny Dental! How did we do? https://x/r/abc Reply STOP to opt out.");
  });
  it("always adds an SMS opt-out line", () => {
    expect(ensureSmsOptOut("Hi {{link}}")).toMatch(/Reply STOP to opt out\.$/);
    expect(ensureSmsOptOut("x reply stop to quit")).toBe("x reply stop to quit");
  });
});

describe("plans", () => {
  const now = new Date("2026-06-15");
  it("allows an active trial and blocks an expired one", () => {
    expect(accountStatus({ plan: "trial", subscriptionStatus: "trialing", trialEndsAt: new Date("2026-06-20") }, now).active).toBe(true);
    expect(accountStatus({ plan: "trial", subscriptionStatus: "trialing", trialEndsAt: new Date("2026-06-01") }, now).active).toBe(false);
  });
  it("blocks canceled subscriptions", () => {
    expect(accountStatus({ plan: "pro", subscriptionStatus: "active", trialEndsAt: now }, now).active).toBe(true);
    expect(accountStatus({ plan: "pro", subscriptionStatus: "canceled", trialEndsAt: now }, now).active).toBe(false);
  });
  it("has per-plan limits", () => {
    expect(monthlyLimit({ plan: "trial" })).toBe(50);
    expect(monthlyLimit({ plan: "pro" })).toBe(2000);
  });
});

describe("review links", () => {
  it("turns a Place ID into a Google review URL", () => {
    expect(toGoogleReviewUrl("ChIJN1t_tDeuEmsRUsoyG83frY4")).toBe(
      "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4",
    );
    expect(toGoogleReviewUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
  });
});
