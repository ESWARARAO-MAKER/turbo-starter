import { describe, expect, it } from "vitest";
import { dueLabel, todayString } from "./dates";

describe("todayString", () => {
  it("formats the local date with zero padding", () => {
    expect(todayString(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("dueLabel", () => {
  const today = "2026-12-14";
  it("marks past dates overdue", () => {
    expect(dueLabel("2026-12-13", today)).toEqual({ text: "Overdue 1 day", tone: "overdue" });
    expect(dueLabel("2026-12-10", today)).toEqual({ text: "Overdue 4 days", tone: "overdue" });
  });
  it("names today and tomorrow", () => {
    expect(dueLabel("2026-12-14", today)).toEqual({ text: "Today", tone: "today" });
    expect(dueLabel("2026-12-15", today)).toEqual({ text: "Tomorrow", tone: "later" });
  });
  it("shows weekday and date further out, across a month end", () => {
    expect(dueLabel("2026-12-18", today).text).toBe("Fri 18 Dec");
    expect(dueLabel("2027-01-02", "2026-12-31").text).toBe("Sat 2 Jan");
  });
});
