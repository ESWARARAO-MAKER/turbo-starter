import { ApiError, createApiClient } from "@starter/api-client";
import { healthResponseSchema } from "@starter/shared";
import type { HealthResponse } from "@starter/shared";

export { ApiError };

const { request } = createApiClient({
  baseUrl: process.env["NEXT_PUBLIC_API_URL"] ?? "http://127.0.0.1:4000",
});

/** One line per API call. The shared client does the fetching, error handling and checking. */
export const api = {
  health: (): Promise<HealthResponse> => request("GET", "/health", healthResponseSchema),
};
