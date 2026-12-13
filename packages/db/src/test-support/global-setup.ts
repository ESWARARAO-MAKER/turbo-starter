import { ensureTestDatabase } from "../testing.js";

/** Create the db package's own test database once per run. */
export default async function setup(): Promise<void> {
  await ensureTestDatabase("starter_test");
}
