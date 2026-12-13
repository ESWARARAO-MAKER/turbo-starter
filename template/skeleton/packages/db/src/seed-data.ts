import type { Database } from "./client.js";
import { DEFAULT_USER_ID } from "./constants.js";
import { users } from "./schema/index.js";

/** Insert the default user. Safe to run more than once. Add your own example rows here. */
export async function seed(db: Database): Promise<void> {
  await db.insert(users).values({ id: DEFAULT_USER_ID }).onConflictDoNothing();
}
