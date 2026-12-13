import TimeLog from "./TimeLog";
import { overlaps, overlapsAny } from "./overlap";

const at = (time: string) => new Date(`2026-10-28T${time}`);
const done = (start: string, end: string, id?: number) =>
  new TimeLog({ id, startTime: at(start), endTime: at(end) });
const running = (start: string) => new TimeLog({ startTime: at(start) });

describe("overlaps", () => {
  it.each([
    ["sharing time", done("09:00", "17:00"), done("10:00", "18:00"), true],
    ["one inside", done("09:00", "17:00"), done("10:00", "11:00"), true],
    ["touching", done("09:00", "12:00"), done("12:00", "13:00"), false],
    ["apart", done("09:00", "10:00"), done("11:00", "12:00"), false],
    // stop and start again within one minute
    ["same minute", done("09:00", "10:00:30"), running("10:00:45"), false],
    ["after a running one", running("09:00"), done("17:00", "18:00"), true],
    ["before a running one", running("12:00"), done("09:00", "12:00"), false],
  ])("%s", (_, a, b, expected) => {
    expect(overlaps(a, b)).toBe(expected);
    expect(overlaps(b, a)).toBe(expected);
  });

  it("does not compare logs of different days", () => {
    const nextDay = new TimeLog({
      startTime: new Date("2026-10-29T08:00"),
      endTime: new Date("2026-10-29T09:00"),
    });

    expect(overlaps(running("09:00"), nextDay)).toBe(false);
  });

  it("ignores the stored version of the time log itself", () => {
    const stored = done("09:00", "10:00", 1);

    expect(overlapsAny(done("09:00", "11:00", 1), [stored])).toBe(false);
    expect(overlapsAny(done("09:00", "11:00", 2), [stored])).toBe(true);
  });
});
