import { describe, expect, it } from "vitest";

import { linesOn, needsSummary } from "@/lib/ceo/summary";

const at = (d: string) => new Date(`${d}T10:00:00`).toISOString();
const log = [
  { id: "a", text: "Auto Mode on", at: at("2026-12-29") },
  { id: "b", text: "Started AYRA", at: at("2026-12-30") },
  { id: "c", text: "Added a task", at: at("2026-12-30") },
];

describe("the daily summary of the activity log", () => {
  it("covers only that day's activity", () => {
    expect(linesOn(log, "2026-12-30").map((l) => l.id)).toEqual(["b", "c"]);
  });
  it("is due when the day has activity it does not cover", () => {
    const today = linesOn(log, "2026-12-30");
    expect(needsSummary(undefined, "2026-12-30", today)).toBe(true);
    const old = { day: "2026-12-29", text: "", upTo: "a", at: "" };
    expect(needsSummary(old, "2026-12-30", today)).toBe(true);
    expect(needsSummary({ ...old, day: "2026-12-30", upTo: "b" }, "2026-12-30", today)).toBe(true);
  });
  it("is not due when it is up to date or the day is empty", () => {
    const today = linesOn(log, "2026-12-30");
    const done = { day: "2026-12-30", text: "", upTo: "c", at: "" };
    expect(needsSummary(done, "2026-12-30", today)).toBe(false);
    expect(needsSummary(undefined, "2026-12-31", linesOn(log, "2026-12-31"))).toBe(false);
  });
});
