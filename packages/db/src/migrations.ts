import path from "node:path";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Database } from "./client.js";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Apply every SQL file in `packages/db/migrations` that has not run yet. */
export async function runMigrations(db: Database): Promise<void> {
  await migrate(db, { migrationsFolder: path.join(here, "..", "migrations") });
}
