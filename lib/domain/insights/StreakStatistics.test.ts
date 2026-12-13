import * as DateFns from "date-fns";
import StreakStatistics from "./StreakStatistics";
import Workday from "../accounting/Workday";
import TimeLogTestFactory from "../tracking/TimeLogTestFactory";
import { HOUR } from "../shared/time-units";

// Mon, 2022-08-01 .. Sun, 2022-08-07, Mon 2022-08-08
const MONDAY = DateFns.parseISO("2022-08-01");
const day = (offset: number) => DateFns.addDays(MONDAY, offset);

function workday(offset: number, hours: number, start = "08:00:00") {
  return new Workday([
    TimeLogTestFactory.testFulfilledTimeLog(day(offset), start, hours),
  ]);
}

const NOW = DateFns.addHours(day(20), 12);

describe("StreakStatistics", () => {
  describe("streaks", () => {
    it("is 0 without workdays", () => {
      const stats = new StreakStatistics([], NOW);
      expect(stats.getCurrentStreak()).toBe(0);
      expect(stats.getLongestStreak()).toBe(0);
    });

    it("counts a single day reaching the target", () => {
      const stats = new StreakStatistics([workday(0, 8)], day(0));
      expect(stats.getCurrentStreak()).toBe(1);
      expect(stats.getLongestStreak()).toBe(1);
    });

    it("skips weekends without breaking the streak", () => {
      const stats = new StreakStatistics(
        [workday(3, 8), workday(4, 9), workday(7, 8)],
        day(7)
      );
      expect(stats.getCurrentStreak()).toBe(3);
      expect(stats.getLongestStreak()).toBe(3);
    });

    it("counts a worked weekend day reaching the target", () => {
      const stats = new StreakStatistics(
        [workday(4, 8), workday(5, 8), workday(7, 8)],
        day(7)
      );
      expect(stats.getCurrentStreak()).toBe(3);
    });

    it("does not break on a worked weekend day below the target", () => {
      const stats = new StreakStatistics(
        [workday(4, 8), workday(5, 2), workday(7, 8)],
        day(7)
      );
      expect(stats.getCurrentStreak()).toBe(2);
    });

    it("breaks on a weekday below the target", () => {
      const stats = new StreakStatistics(
        [workday(0, 8), workday(1, 8), workday(2, 7), workday(3, 8)],
        day(3)
      );
      expect(stats.getCurrentStreak()).toBe(1);
      expect(stats.getLongestStreak()).toBe(2);
    });

    it("breaks on a weekday without time logs (holiday gap)", () => {
      const stats = new StreakStatistics(
        [workday(0, 8), workday(1, 8), workday(3, 8)],
        day(3)
      );
      expect(stats.getCurrentStreak()).toBe(1);
      expect(stats.getLongestStreak()).toBe(2);
    });

    it("breaks when the last weekdays were missed", () => {
      const stats = new StreakStatistics(
        [workday(0, 8), workday(1, 8)],
        day(3)
      );
      expect(stats.getCurrentStreak()).toBe(0);
      expect(stats.getLongestStreak()).toBe(2);
    });

    it("counts today when it reached the target", () => {
      const stats = new StreakStatistics(
        [workday(0, 8), workday(1, 8)],
        DateFns.addHours(day(1), 17)
      );
      expect(stats.getCurrentStreak()).toBe(2);
    });

    it("does not break on unfinished today with some work", () => {
      const stats = new StreakStatistics(
        [workday(0, 8), workday(1, 3)],
        DateFns.addHours(day(1), 12)
      );
      expect(stats.getCurrentStreak()).toBe(1);
    });

    it("does not break on today without time logs", () => {
      const stats = new StreakStatistics(
        [workday(0, 8)],
        DateFns.addHours(day(1), 8)
      );
      expect(stats.getCurrentStreak()).toBe(1);
    });
  });

  describe("streaks of past logs", () => {
    it("has no current streak once weekdays have passed", () => {
      const stats = new StreakStatistics(
        [workday(0, 8), workday(1, 8)],
        DateFns.addYears(MONDAY, 1)
      );
      expect(stats.getCurrentStreak()).toBe(0);
      expect(stats.getLongestStreak()).toBe(2);
    });
  });

  describe("getWorkTimeDeviationMs", () => {
    it("is 0 without workdays or a single day", () => {
      expect(new StreakStatistics([], NOW).getWorkTimeDeviationMs()).toBe(0);
      expect(
        new StreakStatistics([workday(0, 8)], NOW).getWorkTimeDeviationMs()
      ).toBe(0);
    });

    it("is 0 for identical days", () => {
      const stats = new StreakStatistics([workday(0, 8), workday(1, 8)], NOW);
      expect(stats.getWorkTimeDeviationMs()).toBe(0);
    });

    it("returns the population standard deviation", () => {
      const stats = new StreakStatistics([workday(0, 6), workday(1, 10)], NOW);
      expect(stats.getWorkTimeDeviationMs()).toBe(2 * HOUR);
    });
  });

  describe("getLateEndShare", () => {
    it("is undefined without workdays", () => {
      expect(new StreakStatistics([], NOW).getLateEndShare()).toBeUndefined();
    });

    it("is 0 for a single day or equal end times", () => {
      expect(new StreakStatistics([workday(0, 8)], NOW).getLateEndShare()).toBe(
        0
      );
      const stats = new StreakStatistics([workday(0, 8), workday(1, 8)], NOW);
      expect(stats.getLateEndShare()).toBe(0);
    });

    it("returns the share of days ending after the median end", () => {
      const stats = new StreakStatistics(
        [workday(0, 8), workday(1, 8), workday(2, 9), workday(3, 10)],
        NOW
      );
      // ends 16, 16, 17, 18 -> median 16:30 -> 2 of 4 later
      expect(stats.getLateEndShare()).toBe(0.5);
    });

    it("ignores seconds", () => {
      const a = workday(0, 8, "08:00:00");
      const b = new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(day(1), "08:00:30", 8),
      ]);
      expect(new StreakStatistics([a, b], NOW).getLateEndShare()).toBe(0);
    });
  });
});
