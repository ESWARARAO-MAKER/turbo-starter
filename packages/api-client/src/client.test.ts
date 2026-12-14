import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ApiError, createApiClient } from "./index.js";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function clientWith(
  handler: (url: string, init: RequestInit | undefined) => Response | Promise<Response>,
) {
  const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
  const client = createApiClient({
    baseUrl: "http://api.test",
    fetch: async (input, init) => {
      calls.push({ url: String(input), init });
      return handler(String(input), init);
    },
  });
  return { client, calls };
}

const item = z.object({ id: z.string(), name: z.string() });

describe("request", () => {
  it("returns the checked answer and sends no body or headers on a GET", async () => {
    const { client, calls } = clientWith(() => json(200, { id: "1", name: "a" }));
    expect(await client.request("GET", "/things/1", item)).toEqual({ id: "1", name: "a" });
    expect(calls[0]?.url).toBe("http://api.test/things/1");
    expect(calls[0]?.init).toEqual({ method: "GET" });
  });

  it("sends a JSON body with the right header", async () => {
    const { client, calls } = clientWith(() => json(201, { id: "2", name: "b" }));
    await client.request("POST", "/things", item, { name: "b" });
    expect(calls[0]?.init).toMatchObject({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"name":"b"}',
    });
  });

  it("returns nothing for a 204", async () => {
    const { client } = clientWith(() => new Response(null, { status: 204 }));
    expect(await client.request("DELETE", "/things/1", null)).toBeUndefined();
  });

  it("turns the API's error body into an ApiError with its fields", async () => {
    const { client } = clientWith(() =>
      json(400, {
        error: {
          code: "validation_error",
          message: "Check the form",
          fields: { name: "Required" },
        },
      }),
    );
    const error = await client.request("POST", "/things", item, {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "validation_error",
      message: "Check the form",
      fields: { name: "Required" },
    });
  });

  it("copes with an error that is not in the standard shape", async () => {
    const { client } = clientWith(() => new Response("<html>Bad gateway</html>", { status: 502 }));
    const error = await client.request("GET", "/things", item).catch((e: unknown) => e);
    expect(error).toMatchObject({
      status: 502,
      code: "unknown_error",
      message: "Something went wrong",
    });
  });

  it("reports an unreachable server with status 0", async () => {
    const client = createApiClient({
      baseUrl: "http://api.test",
      fetch: () => Promise.reject(new TypeError("fetch failed")),
    });
    const error = await client.request("GET", "/things", item).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 0, code: "network_error" });
  });

  it("refuses an answer that does not match the schema", async () => {
    const { client } = clientWith(() => json(200, { id: 5 }));
    const error = await client.request("GET", "/things/1", item).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "bad_response" });
  });

  it("refuses a success answer that is not JSON", async () => {
    const { client } = clientWith(() => new Response("ok", { status: 200 }));
    const error = await client.request("GET", "/things/1", item).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "bad_response" });
  });
});
