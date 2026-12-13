import { z } from "zod";
import { colorSchema, idSchema } from "./common.js";

export const projectSchema = z.object({
  id: idSchema,
  name: z.string(),
  color: z.string(),
  archived: z.boolean(),
  createdAt: z.string(),
});
export type Project = z.infer<typeof projectSchema>;

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(80),
  color: colorSchema.optional(),
});
export type CreateProject = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    color: colorSchema,
    archived: z.boolean(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Send at least one field to change");
export type UpdateProject = z.infer<typeof updateProjectSchema>;
