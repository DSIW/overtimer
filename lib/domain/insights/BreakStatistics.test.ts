import * as DateFns from "date-fns";
import BreakStatistics from "./BreakStatistics";
import Workday from "../accounting/Workday";
import TimeLogTestFactory from "../tracking/TimeLogTestFactory";
import { HOUR } from "../shared/time-units";

const DAY = DateFns.parseISO("2022-08-01");

function workday(day: Date, logs: [string, number][]) {
  return new Workday(
    logs.map(([start, hours]) =>
      TimeLogTestFactory.testFulfilledTimeLog(day, start, hours)
    )
  );
}

describe("BreakStatistics", () => {
  it("returns zeros without workdays", () => {
    const stats = new BreakStatistics([]);

    expect(stats.hasData()).toBe(false);
    expect(stats.getMedianPauseMs()).toBe(0);
    expect(stats.getMedianBreakCount()).toBe(0);
    expect(stats.getMedianLongestStretchMs()).toBe(0);
    expect(stats.getMaxLongestStretchMs()).toBe(0);
  });

  it("ignores single-log days for the median pause but not the break count", () => {
    const stats = new BreakStatistics([
      workday(DAY, [["09:00:00", 4]]),
      workday(DateFns.addDays(DAY, 1), [
        ["09:00:00", 3],
        ["13:00:00", 4],
      ]),
      workday(DateFns.addDays(DAY, 2), [
        ["08:00:00", 2],
        ["11:00:00", 1],
        ["13:00:00", 5],
      ]),
    ]);

    // pauses: 1h and 1h + 1h = 2h -> median 1.5h
    expect(stats.getMedianPauseMs()).toBe(1.5 * HOUR);
    // break counts: 0, 1, 2
    expect(stats.getMedianBreakCount()).toBe(1);
    // longest stretches: 4h, 4h, 5h
    expect(stats.getMedianLongestStretchMs()).toBe(4 * HOUR);
    expect(stats.getMaxLongestStretchMs()).toBe(5 * HOUR);
  });
});
