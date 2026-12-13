"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

/** Shows that the web app can reach the API, and what the API says about the database and Redis. */
export function StatusCard() {
  const health = useQuery({ queryKey: ["health"], queryFn: api.health });
  return (
    <section
      aria-labelledby="status-heading"
      className="rounded-xl border border-border bg-surface p-4"
    >
      <h2 id="status-heading" className="mb-2 font-medium">
        API status
      </h2>
      {health.isPending && <p className="text-muted">Checking…</p>}
      {health.isError && <p role="alert">The API is not reachable: {health.error.message}</p>}
      {health.data && (
        <p>
          API: <strong>{health.data.status}</strong> · database: {health.data.checks.database} ·
          Redis: {health.data.checks.redis}
        </p>
      )}
    </section>
  );
}
