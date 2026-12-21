import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`);

export const users = sqliteTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

/** One row per user and problem they have opened. */
export const progress = sqliteTable(
  "progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    problemSlug: text("problem_slug").notNull(),
    solvedAt: integer("solved_at", { mode: "timestamp_ms" }),
    attempts: integer("attempts").notNull().default(0),
    hintsUsed: integer("hints_used").notNull().default(0),
    solutionViewed: integer("solution_viewed", { mode: "boolean" }).notNull().default(false),
    lastCode: text("last_code"),
    bestScore: integer("best_score"),
    updatedAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.problemSlug] })],
);

export const submissions = sqliteTable(
  "submissions",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    problemSlug: text("problem_slug").notNull(),
    code: text("code").notNull(),
    status: text("status", { enum: ["accepted", "wrong_answer", "compile_error", "runtime_error", "time_limit"] }).notNull(),
    passed: integer("passed").notNull(),
    total: integer("total").notNull(),
    runtimeMs: integer("runtime_ms"),
    createdAt: createdAt(),
  },
  (t) => [index("submissions_user_problem").on(t.userId, t.problemSlug)],
);

/** Counts Claude requests per user per UTC day, for the daily limit. */
export const aiUsage = sqliteTable(
  "ai_usage",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export type User = typeof users.$inferSelect;
export type Progress = typeof progress.$inferSelect;
export type Submission = typeof submissions.$inferSelect;
