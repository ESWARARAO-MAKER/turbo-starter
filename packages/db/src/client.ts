import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema/index.js";

export type Database = ReturnType<typeof createDb>["db"];

export interface DbOptions {
  /** Most connections the pool opens at once. Default 10. */
  max?: number;
  /** A statement running longer than this is cancelled by Postgres. Default 15 s; 0 turns it off. */
  statementTimeoutMs?: number;
  /** An unused connection is closed after this long. Default 30 s. */
  idleTimeoutMs?: number;
  /** Encrypt the connection and check the server certificate. Use for hosted databases. */
  ssl?: boolean;
  /** Shows in pg_stat_activity, so you can tell which service runs which query. */
  applicationName?: string;
  /** Called when an idle connection fails (for example the database restarts). */
  onError?: (error: Error) => void;
}

/** Open a connection pool. Call `close()` when finished (tests, scripts and servers on shutdown). */
export function createDb(connectionString: string, options: DbOptions = {}) {
  const pool = new pg.Pool({
    connectionString,
    max: options.max ?? 10,
    statement_timeout: options.statementTimeoutMs ?? 15_000,
    idleTimeoutMillis: options.idleTimeoutMs ?? 30_000,
    ...(options.ssl ? { ssl: true } : {}),
    ...(options.applicationName ? { application_name: options.applicationName } : {}),
  });
  // Without a listener, a failed idle connection would crash the whole process.
  pool.on("error", (error) => options.onError?.(error));
  const db = drizzle({ client: pool, schema });
  return { db, pool, close: () => pool.end() };
}
