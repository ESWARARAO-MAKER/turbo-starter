import type { FastifyRequest } from "fastify";
import { DEFAULT_USER_ID } from "@starter/db";

/**
 * The only place that decides who is making a request.
 * v1 has no login, so it is always the seeded default user. v2 reads the session here
 * and nothing else needs to change.
 */
export function getCurrentUserId(_request: FastifyRequest): string {
  return DEFAULT_USER_ID;
}
