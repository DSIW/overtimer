import * as DateFns from "date-fns";
import Workday from "./Workday";
import TimeLogTestFactory from "../tracking/TimeLogTestFactory";
import { HOUR } from "../shared/time-units";

// test week: Mon, 2022-08-01 .. Sun, 2022-08-07
const DAY = DateFns.parseISO("2022-08-01");

describe("Workday", () => {
  describe("fromTimelogs", () => {
    it("returns workdays grouped by day", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "13:00:00",
        1
      );
      const timeLogNextDay = TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.addDays(DAY, 1),
        "09:00:00",
        1
      );

      const workdays = Workday.fromTimeLogs([
        timeLog,
        timeLog2,
        timeLogNextDay,
      ]);

      expect(workdays.length).toBe(2);
    });
  });

  describe("getWeekday", () => {
    it("returns weekday as string", () => {
      const workday = new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 1),
      ]);

      expect(workday.getWeekday()).toBe("Monday");
    });
  });

  describe("format", () => {
    it("returns formatted date", () => {
      const workday = new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 1),
      ]);

      expect(workday.format("yyyy")).toBe("2022");
    });
  });

  describe("getStartTime", () => {
    it("returns start time if one timelog", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );

      const workday = new Workday([timeLog]);

      expect(workday.getStartTime()).toEqual(timeLog.startTime);
    });

    it("returns min start time if multiple timelogs", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "13:00:00",
        1
      );

      const workday = new Workday([timeLog, timeLog2]);

      expect(workday.getStartTime()).toEqual(timeLog.startTime);
    });
  });

  describe("getEndTime", () => {
    it("returns end time if one timelog", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );

      const workday = new Workday([timeLog]);

      expect(workday.getEndTime()).toEqual(timeLog.endTime);
    });

    it("returns max end time if multiple timelogs", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "13:00:00",
        1
      );

      const workday = new Workday([timeLog, timeLog2]);

      expect(workday.getEndTime()).toEqual(timeLog2.endTime);
    });
  });

  describe("getTotalWorkTimeMs", () => {
    it("returns total work time if one timelog", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "13:00:00",
        1
      );

      const workday = new Workday([timeLog, timeLog2]);

      expect(workday.getTotalWorkTimeMs()).toEqual(2 * HOUR);
    });
  });

  describe("getCappedTotalWorkTimeMs", () => {
    it("returns work limit if limit is exceeded", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        9
      );

      const workday = new Workday([timeLog]);

      expect(workday.getCappedTotalWorkTimeMs()).toEqual(8 * HOUR);
    });

    it("returns work time if not exceeding limit", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        8
      );

      const workday = new Workday([timeLog]);

      expect(workday.getCappedTotalWorkTimeMs()).toEqual(8 * HOUR);
    });
  });

  describe("getOvertimeMs", () => {
    it("returns 0 overtime time if less than 8 hours of work", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );

      const workday = new Workday([timeLog]);

      expect(workday.getOvertimeMs()).toEqual(0 * HOUR);
    });

    it("returns total overtime time if more than 8 hours of work", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        8
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "13:00:00",
        1
      );

      const workday = new Workday([timeLog, timeLog2]);

      expect(workday.getOvertimeMs()).toEqual(1 * HOUR);
    });
  });

  describe("hasOvertime", () => {
    it("returns true if more than 8 hours of work", () => {
      const workday = new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 9),
      ]);

      expect(workday.hasOvertime()).toBe(true);
    });

    it("returns false if nor more than 8 hours of work", () => {
      const workday = new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 8),
      ]);

      expect(workday.hasOvertime()).toBe(false);
    });
  });

  describe("getOverAndUndertimeMs", () => {
    it("returns overtime time if more than 8 hours of work", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        9
      );

      const workday = new Workday([timeLog]);

      expect(workday.getOverAndUndertimeMs()).toEqual(1 * HOUR);
    });

    it("returns negative overtime if less than 8 hours of work", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        7
      );

      const workday = new Workday([timeLog]);

      expect(workday.getOverAndUndertimeMs()).toEqual(-1 * HOUR);
    });
  });

  describe("getPauseMs", () => {
    it("returns 0 if one timelog", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );

      const workday = new Workday([timeLog]);

      expect(workday.getPauseMs()).toEqual(0);
    });

    it("returns time between time logs", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );

      const timeLogAfterBreak = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "11:00:00",
        1
      );

      const timeLogAfterSecBreak = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "13:00:00",
        1
      );

      const workday = new Workday([
        timeLog,
        timeLogAfterBreak,
        timeLogAfterSecBreak,
      ]);

      expect(workday.getPauseMs()).toEqual(2 * HOUR);
    });
  });

  describe("measures at and around the daily target of 8 hours", () => {
    const workdayOf = (hours: number) =>
      new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "08:00:00", hours),
      ]);

    it("caps work time only above the target, keeping a shorter day as is", () => {
      expect(workdayOf(7).getCappedTotalWorkTimeMs()).toEqual(7 * HOUR);
    });

    it("has no overtime when exactly the target is worked", () => {
      expect(workdayOf(8).getOvertimeMs()).toEqual(0);
    });

    it("has neither over- nor undertime when exactly the target is worked", () => {
      expect(workdayOf(8).getOverAndUndertimeMs()).toEqual(0);
    });

    it("sums the work time of all time logs before comparing with the target", () => {
      const workday = new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "08:00:00", 5),
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "14:00:00", 4),
      ]);

      expect(workday.getTotalWorkTimeMs()).toEqual(9 * HOUR);
      expect(workday.hasOvertime()).toBe(true);
      expect(workday.getOvertimeMs()).toEqual(1 * HOUR);
      expect(workday.getOverAndUndertimeMs()).toEqual(1 * HOUR);
      expect(workday.getCappedTotalWorkTimeMs()).toEqual(8 * HOUR);
    });

    it("reports an undertime day as negative over/undertime but zero overtime", () => {
      const workday = workdayOf(6);

      expect(workday.hasOvertime()).toBe(false);
      expect(workday.getOverAndUndertimeMs()).toEqual(-2 * HOUR);
      expect(workday.getOvertimeMs()).toEqual(0);
    });
  });

  describe("getPauseMs with unordered time logs", () => {
    it("sums the gaps between consecutive time logs regardless of input order", () => {
      const workday = new Workday([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "13:00:00", 1),
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 1),
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "10:30:00", 1),
      ]);

      // gaps: 10:00-10:30 (0.5h) and 11:30-13:00 (1.5h)
      expect(workday.getPauseMs()).toEqual(2 * HOUR);
    });
  });

  describe("validation", () => {
    it("throws error if any timelog is running", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );
      const timeLog2 = TimeLogTestFactory.testRunningTimeLog(DAY);

      expect(() => {
        new Workday([timeLog, timeLog2]);
      }).toThrow();
    });

    it("throws error if timelog are at multiple days", () => {
      const timeLog = TimeLogTestFactory.testFulfilledTimeLog(
        DAY,
        "09:00:00",
        1
      );
      const timeLog2 = TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.addDays(DAY, 1),
        "09:00:00",
        1
      );

      expect(() => {
        new Workday([timeLog, timeLog2]);
      }).toThrow();
    });

    it("throws error if timelogs are empty", () => {
      expect(() => {
        new Workday([]);
      }).toThrow();
    });
  });
});
