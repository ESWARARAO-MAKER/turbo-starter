/** Today as YYYY-MM-DD in the browser's own time zone. */
export function todayString(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function dayNumber(date: string): number {
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  return Math.round(Date.UTC(year, month - 1, day) / 86_400_000);
}

export interface DueLabel {
  text: string;
  tone: "overdue" | "today" | "later";
}

/** A short human label for a due date: "Overdue 3 days", "Today", "Tomorrow", "Fri 18 Dec". */
export function dueLabel(dueDate: string, today: string): DueLabel {
  const diff = dayNumber(dueDate) - dayNumber(today);
  if (diff < 0)
    return { text: diff === -1 ? "Overdue 1 day" : `Overdue ${-diff} days`, tone: "overdue" };
  if (diff === 0) return { text: "Today", tone: "today" };
  if (diff === 1) return { text: "Tomorrow", tone: "later" };
  const [year, month, day] = dueDate.split("-").map(Number) as [number, number, number];
  const text = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return { text, tone: "later" };
}
