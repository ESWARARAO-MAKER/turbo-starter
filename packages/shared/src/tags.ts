import { z } from "zod";
import { idSchema } from "./common.js";

export const tagSchema = z.object({ id: idSchema, name: z.string() });
export type Tag = z.infer<typeof tagSchema>;

export const createTagSchema = z.object({ name: z.string().trim().min(1).max(40) });
export type CreateTag = z.infer<typeof createTagSchema>;
