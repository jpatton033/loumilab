import { describe, it, expect } from "vitest";
import { hoursProblem, formatDuration, nextDays } from "./appointments";

describe("appointments", () => {
  it("rejects closing before opening", () => {
    expect(hoursProblem([{ weekday: 1, start_time: "17:00", end_time: "09:00" }])).toMatch(/Monday/);
  });
  it("rejects overlapping hours on the same day", () => {
    expect(hoursProblem([{ weekday: 2, start_time: "09:00", end_time: "12:00" }, { weekday: 2, start_time: "11:00", end_time: "14:00" }])).toMatch(/overlap/);
  });
  it("allows split days", () => {
    expect(hoursProblem([{ weekday: 2, start_time: "09:00", end_time: "12:00" }, { weekday: 2, start_time: "13:00", end_time: "17:00" }])).toBeNull();
  });
  it("formats durations", () => {
    expect(formatDuration(30)).toBe("30 min");
    expect(formatDuration(90)).toBe("1 hr 30 min");
    expect(formatDuration(120)).toBe("2 hr");
  });
  it("lists days in the business time zone", () => {
    expect(nextDays(2, "America/New_York", new Date("2026-12-06T03:00:00Z"))).toEqual(["2026-12-05", "2026-12-06"]);
  });
});
