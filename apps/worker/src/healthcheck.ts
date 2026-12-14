import { loadEnv } from "./env.js";
import { isAlive } from "./health.js";

// Exit code 0 when the worker is alive, 1 when not. Usable as a Docker or process-manager health check.
process.exit(isAlive(loadEnv().HEALTH_FILE) ? 0 : 1);
