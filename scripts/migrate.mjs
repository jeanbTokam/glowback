// Applies the SQL migrations in ./drizzle to DATABASE_URL (defaults to file:local.db).
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

const client = createClient({
  url: process.env.DATABASE_URL ?? process.env.TURSO_DATABASE_URL ?? "file:local.db",
  authToken: process.env.DATABASE_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN,
});
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
console.log("Database is up to date.");
client.close();
