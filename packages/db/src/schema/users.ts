import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** v1 has one seeded user. v2 adds password hashes and sessions to this table. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
