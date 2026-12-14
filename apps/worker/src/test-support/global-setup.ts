import { ensureTestDatabase } from "@starter/db/testing";

/** The worker's own test database, so packages running in parallel never collide. */
export default async function setup(): Promise<void> {
  await ensureTestDatabase("starter_worker_test");
}
