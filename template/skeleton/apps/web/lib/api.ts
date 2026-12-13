import { errorResponseSchema, healthResponseSchema } from "@starter/shared";
import type { HealthResponse } from "@starter/shared";
import type { z } from "zod";

const BASE_URL = process.env["NEXT_PUBLIC_API_URL"] ?? "http://127.0.0.1:4000";

/** What the API said went wrong, in a form the UI can show. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

async function request<S extends z.ZodType>(
  method: string,
  path: string,
  schema: S | null,
  body?: unknown,
): Promise<z.output<S>> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network_error", "Cannot reach the server. Check your connection.");
  }
  if (!response.ok) {
    const parsed = errorResponseSchema.safeParse(await response.json().catch(() => null));
    if (parsed.success)
      throw new ApiError(
        response.status,
        parsed.data.error.code,
        parsed.data.error.message,
        parsed.data.error.fields,
      );
    throw new ApiError(response.status, "unknown_error", "Something went wrong");
  }
  if (schema === null || response.status === 204) return undefined as z.output<S>;
  return (schema as z.ZodType).parse(await response.json()) as z.output<S>;
}

/** One function per API call. Every response is checked against the same schema the API uses. */
export const api = {
  health: (): Promise<HealthResponse> => request("GET", "/health", healthResponseSchema),
};
