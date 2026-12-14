import type { Logger } from "@starter/logger";
import { createRedis } from "@starter/redis";
import type { Redis } from "@starter/redis";
import { Queue, UnrecoverableError, Worker } from "bullmq";
import type { Job, JobsOptions } from "bullmq";
import type { z } from "zod";

export type { Redis } from "@starter/redis";

/** A queue and the shape of the data its jobs carry. Define it once and import it where jobs are added and run. */
export interface QueueDef<S extends z.ZodType = z.ZodType> {
  readonly name: string;
  readonly schema: S;
}

export function defineQueue<S extends z.ZodType>(name: string, schema: S): QueueDef<S> {
  return { name, schema };
}

/**
 * A Redis connection for queues. BullMQ's workers wait on Redis for new jobs, so the connection
 * must not give up on commands (`maxRetriesPerRequest: null`). Use this, not a normal client.
 */
export function createQueueConnection(url: string, name: string, logger?: Logger): Redis {
  return createRedis(url, { name, maxRetriesPerRequest: null, ...(logger ? { logger } : {}) });
}

/** Retries and clean-up that suit most jobs. Any of them can be overridden per job. */
export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 1000 },
  removeOnComplete: { age: 24 * 3600 },
  removeOnFail: { age: 7 * 24 * 3600 },
};

export interface Producer<S extends z.ZodType> {
  /** Checks the data against the schema first, so a bad job never reaches the queue. */
  add(data: z.input<S>, options?: JobsOptions): Promise<string>;
  /** Run a job on a cron pattern (for example "0 8 * * *"). Calling it again with the same id updates it. */
  schedule(
    id: string,
    schedule: { pattern: string; timezone?: string },
    data: z.input<S>,
  ): Promise<void>;
  close(): Promise<void>;
}

export function createProducer<S extends z.ZodType>(
  def: QueueDef<S>,
  connection: Redis,
): Producer<S> {
  const queue = new Queue(def.name, { connection, defaultJobOptions: DEFAULT_JOB_OPTIONS });
  return {
    async add(data, options) {
      const checked = def.schema.parse(data);
      const job = await queue.add(def.name, checked, options);
      return job.id ?? "";
    },
    async schedule(id, schedule, data) {
      const checked = def.schema.parse(data);
      await queue.upsertJobScheduler(
        id,
        { pattern: schedule.pattern, ...(schedule.timezone ? { tz: schedule.timezone } : {}) },
        { name: def.name, data: checked },
      );
    },
    close: () => queue.close(),
  };
}

export interface JobContext {
  jobId: string;
  /** 1 for the first try, 2 for the first retry, and so on. */
  attempt: number;
  /** Already carries the queue name and job id on every line. */
  logger: Logger;
}

export interface WorkerOptions {
  logger: Logger;
  concurrency?: number;
}

export interface RunningWorker {
  /** Stop taking jobs and wait for running ones to finish, up to the timeout, then cut them off. */
  close(timeoutMs?: number): Promise<void>;
}

export function startWorker<S extends z.ZodType>(
  def: QueueDef<S>,
  connection: Redis,
  handler: (data: z.output<S>, context: JobContext) => Promise<void>,
  options: WorkerOptions,
): RunningWorker {
  let running = 0;
  const worker = new Worker(
    def.name,
    async (job) => {
      running += 1;
      try {
        await process(job);
      } finally {
        running -= 1;
      }
    },
    { connection, concurrency: options.concurrency ?? 1 },
  );
  async function process(job: Job): Promise<void> {
    const logger = options.logger.child({ queue: def.name, jobId: job.id });
    const checked = def.schema.safeParse(job.data);
    if (!checked.success) {
      // Retrying cannot fix bad data, so fail at once.
      logger.error(
        { problems: checked.error.issues.map((i) => i.message) },
        "Job has invalid data",
      );
      throw new UnrecoverableError("Invalid job data");
    }
    logger.info({ attempt: job.attemptsMade + 1 }, "Job started");
    const started = Date.now();
    await handler(checked.data, { jobId: job.id ?? "", attempt: job.attemptsMade + 1, logger });
    logger.info({ ms: Date.now() - started }, "Job finished");
  }
  worker.on("failed", (job, error) => {
    const willRetry =
      job !== undefined &&
      job.attemptsMade < (job.opts.attempts ?? 1) &&
      !(error instanceof UnrecoverableError);
    options.logger.warn(
      {
        queue: def.name,
        jobId: job?.id,
        attempt: job?.attemptsMade,
        willRetry,
        err: error.message,
      },
      "Job failed",
    );
  });
  worker.on("error", (error) =>
    options.logger.error({ queue: def.name, err: error.message }, "Worker error"),
  );
  return {
    async close(timeoutMs = 30_000) {
      // Stop taking new jobs but leave running ones alone, wait for them, then close for good.
      // (Closing normally and "forcing" later does not work: the second call joins the first.)
      await worker.pause(true);
      const deadline = Date.now() + timeoutMs;
      while (running > 0 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 25));
      // A job still running now is left behind; BullMQ will notice it stalled and run it again.
      await worker.close(true);
    },
  };
}
