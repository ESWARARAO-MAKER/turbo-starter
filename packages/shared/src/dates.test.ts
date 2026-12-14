import { describe, expect, it } from "vitest";
import { todayIn } from "./dates.js";

describe("todayIn", () => {
  it("gives the local date, which can differ between zones at the same instant", () => {
    const instant = new Date("2026-12-14T20:00:00Z"); // 01:30 on the 15th in India
    expect(todayIn("UTC", instant)).toBe("2026-12-14");
    expect(todayIn("Asia/Kolkata", instant)).toBe("2026-12-15");
  });
});
