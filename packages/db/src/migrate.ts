import { createDb } from "./client.js";
import { runMigrations } from "./migrations.js";

const url = process.env["DATABASE_URL"];
if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");

const { db, close } = createDb(url, { statementTimeoutMs: 0, applicationName: "migrate" });
try {
  await runMigrations(db);
  console.log("Migrations applied.");
} finally {
  await close();
}
