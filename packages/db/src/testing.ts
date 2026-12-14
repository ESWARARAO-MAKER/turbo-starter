import pg from "pg";
import { createDb } from "./client.js";
import { runMigrations } from "./migrations.js";

const SERVER_URL =
  process.env["TEST_DATABASE_URL"] ?? "postgresql://starter:starter@localhost:5434/starter_test";

/** Connection string for a named test database on the test server. Each package uses its own name. */
export function testDatabaseUrl(name: string): string {
  const url = new URL(SERVER_URL);
  url.pathname = `/${name}`;
  return url.toString();
}

/** Create the named test database if missing and apply all migrations. Returns its connection string. */
export async function ensureTestDatabase(name: string): Promise<string> {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new Error(`Bad database name: ${name}`);
  const url = testDatabaseUrl(name);
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    const found = await admin.query("select 1 from pg_database where datname = $1", [name]);
    if (found.rowCount === 0) await admin.query(`create database "${name}"`);
  } finally {
    await admin.end();
  }
  const { db, close } = createDb(url, { statementTimeoutMs: 0 });
  try {
    await runMigrations(db);
  } finally {
    await close();
  }
  return url;
}
