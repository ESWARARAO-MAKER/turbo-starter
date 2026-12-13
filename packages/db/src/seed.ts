import { createDb } from "./client.js";
import { seed } from "./seed-data.js";

const url = process.env["DATABASE_URL"];
if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");

const { db, close } = createDb(url);
try {
  await seed(db);
  console.log("Seed complete.");
} finally {
  await close();
}
