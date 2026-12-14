import type { RegisteredJob } from "../job.js";
import { dueTodayDigest } from "./due-today-digest.js";

/** Every job this worker runs. Add yours here. */
export const jobs: RegisteredJob[] = [dueTodayDigest];
