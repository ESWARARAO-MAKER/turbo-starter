import type { RegisteredJob } from "../job.js";
import { dailySummary } from "./daily-summary.js";

/** Every job this worker runs. Add yours here. */
export const jobs: RegisteredJob[] = [dailySummary];
