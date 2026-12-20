import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, index, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

export const businesses = sqliteTable("businesses", {
  id: id(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  industry: text("industry", { enum: ["clinic", "restaurant", "other"] }).notNull().default("other"),
  googleReviewUrl: text("google_review_url"),
  yelpUrl: text("yelp_url"),
  facebookUrl: text("facebook_url"),
  replyTone: text("reply_tone").notNull().default("Warm, professional and concise."),
  emailSubject: text("email_subject").notNull(),
  emailTemplate: text("email_template").notNull(),
  smsTemplate: text("sms_template").notNull(),
  followUpDays: integer("follow_up_days").notNull().default(3),
  apiKey: text("api_key").notNull().unique(),
  plan: text("plan", { enum: ["trial", "starter", "pro"] }).notNull().default("trial"),
  subscriptionStatus: text("subscription_status").notNull().default("trialing"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  trialEndsAt: integer("trial_ends_at", { mode: "timestamp" }).notNull(),
  createdAt: createdAt(),
});

export const customers = sqliteTable(
  "customers",
  {
    id: id(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    optedOut: integer("opted_out", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("customers_business_idx").on(t.businessId)],
);

export const reviewRequests = sqliteTable(
  "review_requests",
  {
    id: id(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    channel: text("channel", { enum: ["email", "sms"] }).notNull(),
    status: text("status", {
      enum: ["sent", "failed", "opened", "rated", "clicked"],
    }).notNull(),
    rating: integer("rating"),
    clickedSite: text("clicked_site"),
    error: text("error"),
    sentAt: integer("sent_at", { mode: "timestamp" }),
    openedAt: integer("opened_at", { mode: "timestamp" }),
    clickedAt: integer("clicked_at", { mode: "timestamp" }),
    followUpSentAt: integer("follow_up_sent_at", { mode: "timestamp" }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("review_requests_token_idx").on(t.token),
    index("review_requests_business_idx").on(t.businessId),
  ],
);

export const feedback = sqliteTable(
  "feedback",
  {
    id: id(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    requestId: text("request_id").references(() => reviewRequests.id, { onDelete: "set null" }),
    customerName: text("customer_name"),
    rating: integer("rating").notNull(),
    message: text("message").notNull(),
    resolved: integer("resolved", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("feedback_business_idx").on(t.businessId)],
);

export const reviews = sqliteTable(
  "reviews",
  {
    id: id(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    source: text("source", { enum: ["google", "yelp", "facebook", "other"] }).notNull(),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(),
    text: text("text").notNull().default(""),
    reviewDate: integer("review_date", { mode: "timestamp" }).notNull(),
    aiDraft: text("ai_draft"),
    reply: text("reply"),
    status: text("status", { enum: ["new", "drafted", "replied"] }).notNull().default("new"),
    createdAt: createdAt(),
  },
  (t) => [index("reviews_business_idx").on(t.businessId)],
);

export type User = typeof users.$inferSelect;
export type Business = typeof businesses.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type ReviewRequest = typeof reviewRequests.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
