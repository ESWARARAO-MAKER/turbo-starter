import { z } from "zod";
import { dateSchema, idSchema } from "./common.js";
import { tagSchema } from "./tags.js";

export const prioritySchema = z.enum(["low", "normal", "high"]);
export const statusSchema = z.enum(["open", "done"]);
export type Priority = z.infer<typeof prioritySchema>;
export type Status = z.infer<typeof statusSchema>;

export const taskSchema = z.object({
  id: idSchema,
  title: z.string(),
  notes: z.string(),
  dueDate: dateSchema.nullable(),
  priority: prioritySchema,
  status: statusSchema,
  projectId: idSchema.nullable(),
  tags: z.array(tagSchema),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Task = z.infer<typeof taskSchema>;

const title = z.string().trim().min(1, "Title is required").max(200);

export const createTaskSchema = z.object({
  title,
  notes: z.string().max(10_000).optional(),
  dueDate: dateSchema.nullable().optional(),
  priority: prioritySchema.optional(),
  projectId: idSchema.nullable().optional(),
  tagIds: z.array(idSchema).max(20).optional(),
});
export type CreateTask = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z
  .object({
    title,
    notes: z.string().max(10_000),
    dueDate: dateSchema.nullable(),
    priority: prioritySchema,
    status: statusSchema,
    projectId: idSchema.nullable(),
    tagIds: z.array(idSchema).max(20),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Send at least one field to change");
export type UpdateTask = z.infer<typeof updateTaskSchema>;

/**
 * Views:
 *  today     open tasks due today or earlier (overdue included)
 *  upcoming  open tasks due after today
 *  all       every task, open and done
 *  done      completed tasks
 */
export const viewSchema = z.enum(["today", "upcoming", "all", "done"]);
export type View = z.infer<typeof viewSchema>;

export const listTasksQuerySchema = z.object({
  view: viewSchema.default("all"),
  project: idSchema.optional(),
  tag: idSchema.optional(),
  q: z.string().trim().min(1).max(200).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

export const taskListSchema = z.object({
  items: z.array(taskSchema),
  nextCursor: z.string().nullable(),
});
export type TaskList = z.infer<typeof taskListSchema>;
