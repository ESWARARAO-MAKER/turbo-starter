import { sql } from "drizzle-orm";
import { DEFAULT_USER_ID, createDb, users } from "@starter/db";
import { testDatabaseUrl } from "@starter/db/testing";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";
import type { AppDeps } from "../deps.js";

export interface Harness {
  app: FastifyInstance;
  db: ReturnType<typeof createDb>["db"];
  close: () => Promise<void>;
}

/** A real app on a real, emptied test database with the default user in place. */
export async function startHarness(overrides: Partial<AppDeps> = {}): Promise<Harness> {
  const { db, close: closeDb } = createDb(testDatabaseUrl("starter_api_test"));
  // Add your own tables to this list as you create them.
  await db.execute(sql`truncate table users restart identity cascade`);
  await db.insert(users).values({ id: DEFAULT_USER_ID });
  const app = await buildApp({
    db,
    webOrigin: "http://localhost:3000",
    timezone: "UTC",
    ...overrides,
  });
  await app.ready();
  return {
    app,
    db,
    close: async () => {
      await app.close();
      await closeDb();
    },
  };
}
