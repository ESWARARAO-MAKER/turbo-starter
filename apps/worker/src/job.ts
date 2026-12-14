import type { Database } from "@starter/db";
import type { Logger } from "@starter/logger";
import { createProducer, startWorker } from "@starter/queue";
import type { JobContext, QueueDef, Redis } from "@starter/queue";
import type { z } from "zod";

export interface WorkerDeps {
  db: Database;
  logger: Logger;
  timezone: string;
  digestHour: number;
}

export interface RunningJob {
  close(timeoutMs?: number): Promise<void>;
}

/** A job with its types erased, so a list of different jobs can be started the same way. */
export interface RegisteredJob {
  name: string;
  start(connection: Redis, deps: WorkerDeps): Promise<RunningJob>;
}

/** Describe one kind of job: its queue, what it does, and (optionally) when it repeats. */
export function defineJob<S extends z.ZodType>(spec: {
  queue: QueueDef<S>;
  handler: (data: z.output<S>, context: JobContext, deps: WorkerDeps) => Promise<void>;
  schedule?: (deps: WorkerDeps) => {
    id: string;
    pattern: string;
    timezone?: string;
    data: z.input<S>;
  };
}): RegisteredJob {
  return {
    name: spec.queue.name,
    async start(connection, deps) {
      const worker = startWorker(
        spec.queue,
        connection,
        (data, context) => spec.handler(data, context, deps),
        { logger: deps.logger },
      );
      const producer = createProducer(spec.queue, connection);
      if (spec.schedule) {
        const { id, pattern, timezone, data } = spec.schedule(deps);
        await producer.schedule(id, { pattern, ...(timezone ? { timezone } : {}) }, data);
      }
      return {
        async close(timeoutMs) {
          await worker.close(timeoutMs);
          await producer.close();
        },
      };
    },
  };
}
