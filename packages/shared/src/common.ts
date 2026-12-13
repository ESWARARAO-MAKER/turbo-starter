import { z } from "zod";

export const idSchema = z.uuid();
export const idParamsSchema = z.object({ id: idSchema });

/** A calendar date as YYYY-MM-DD. */
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .refine(
    (value) =>
      !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
      new Date(`${value}T00:00:00Z`).toISOString().startsWith(value),
    "Not a real date",
  );

export const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #16a34a");
