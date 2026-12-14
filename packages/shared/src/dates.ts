/** Today's date (YYYY-MM-DD) in the given IANA time zone. The API and the worker both decide "today" with this. */
export function todayIn(timezone: string, now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
