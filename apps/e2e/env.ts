import path from "node:path";
import { fileURLToPath } from "node:url";

export const API_PORT = 4100;
export const WEB_PORT = 3100;
export const API_URL = `http://127.0.0.1:${API_PORT}`;
export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** Redis database 1 is used so a development session in database 0 is never touched. */
export const REDIS_URL = process.env["TEST_REDIS_URL"]
  ? `${process.env["TEST_REDIS_URL"]}/1`
  : "redis://localhost:6380/1";
