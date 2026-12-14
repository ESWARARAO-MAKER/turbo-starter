import { errorResponseSchema } from "@starter/shared";
import type { z } from "zod";

/** What the API said went wrong, in a form a screen can show. `status` is 0 when the server could not be reached. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientOptions {
  /** For example "http://127.0.0.1:4000". */
  baseUrl: string;
  /** Replace the global fetch (tests do). */
  fetch?: typeof fetch;
}

export interface ApiClient {
  /**
   * Send one request and check the answer against `schema`. Pass `null` for answers with no body.
   * Throws `ApiError` for every kind of failure, so a screen only has one thing to catch.
   */
  request<S extends z.ZodType>(
    method: string,
    path: string,
    schema: S | null,
    body?: unknown,
  ): Promise<z.output<S>>;
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const send = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  return {
    async request(method, path, schema, body) {
      let response: Response;
      try {
        response = await send(`${options.baseUrl}${path}`, {
          method,
          ...(body === undefined
            ? {}
            : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
        });
      } catch {
        throw new ApiError(0, "network_error", "Cannot reach the server. Check your connection.");
      }

      if (!response.ok) {
        const parsed = errorResponseSchema.safeParse(await response.json().catch(() => null));
        if (parsed.success) {
          const { code, message, fields } = parsed.data.error;
          throw new ApiError(response.status, code, message, fields);
        }
        throw new ApiError(response.status, "unknown_error", "Something went wrong");
      }

      if (schema === null || response.status === 204) return undefined as never;

      const json: unknown = await response.json().catch(() => undefined);
      const checked = schema.safeParse(json);
      if (!checked.success) {
        throw new ApiError(response.status, "bad_response", "The server sent an unexpected answer");
      }
      return checked.data as never;
    },
  };
}
