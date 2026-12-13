import { pgEnum } from "drizzle-orm/pg-core";

export const priorityEnum = pgEnum("task_priority", ["low", "normal", "high"]);
export const statusEnum = pgEnum("task_status", ["open", "done"]);
