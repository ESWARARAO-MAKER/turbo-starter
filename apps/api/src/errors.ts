import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import type { z } from "zod";
import type { ErrorResponse } from "@starter/shared";

/** An error the client should see, with a stable machine-readable code. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export function notFound(what: string): AppError {
  return new AppError(404, "not_found", `${what} not found`);
}

/** Check data against a schema; on failure throw a 400 listing each bad field. */
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[issue.path.join(".") || "body"] ??= issue.message;
  throw new AppError(400, "validation_error", "Some fields are invalid", fields);
}

function pgCode(error: unknown): string | undefined {
  const e = error as { code?: unknown; cause?: { code?: unknown } };
  const code = e?.cause?.code ?? e?.code;
  return typeof code === "string" ? code : undefined;
}

function body(code: string, message: string, fields?: Record<string, string>): ErrorResponse {
  return { error: { code, message, ...(fields ? { fields } : {}) } };
}

export function errorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (error instanceof AppError)
    return reply.status(error.status).send(body(error.code, error.message, error.fields));
  const status = (error as FastifyError).statusCode;
  if (status === 429)
    return reply
      .status(429)
      .send(body("rate_limited", "Too many requests. Slow down and try again."));
  const code = pgCode(error);
  if (code === "23505") return reply.status(409).send(body("conflict", "That already exists"));
  if (code === "23503")
    return reply.status(400).send(body("invalid_reference", "A referenced item does not exist"));
  if (status && status >= 400 && status < 500)
    return reply.status(status).send(body("bad_request", error.message));
  request.log.error(error);
  return reply.status(500).send(body("internal_error", "Something went wrong on our side"));
}
