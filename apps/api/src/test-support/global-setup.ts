import { ensureTestDatabase } from "@starter/db/testing";

/** The API's own test database, separate from the db package's, so parallel packages never collide. */
export default async function setup(): Promise<void> {
  await ensureTestDatabase("starter_api_test");
}
