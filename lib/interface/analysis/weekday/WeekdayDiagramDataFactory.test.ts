import * as DateFns from "date-fns";
import TimeLogTestFactory from "../../../domain/TimeLogTestFactory";
import WeekdayDiagramDataFactory from "./WeekdayDiagramDataFactory";
import { HOUR } from "../../../domain/time-constants";

const DAY = DateFns.parseISO("2022-08-01");

describe("WeekdayDiagramDataFactory", () => {
  describe("getData()", () => {
    it("returns correct values if one time log", () => {
      const timeLogDiagram = new WeekdayDiagramDataFactory([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 1),
      ]);

      expect(timeLogDiagram.createData()).toEqual([
        {
          weekday: "Monday",
          weekdayShort: "MON",
          pause: 0,
          overtime: 0,
          work: 1 * HOUR,
        },
      ]);
    });

    it("returns correct values if time logs are at same day", () => {
      const timeLogDiagram = new WeekdayDiagramDataFactory([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 1),
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "11:00:00", 1),
      ]);

      expect(timeLogDiagram.createData()).toEqual([
        {
          weekday: "Monday",
          weekdayShort: "MON",
          pause: 1 * HOUR,
          overtime: 0,
          work: 2 * HOUR,
        },
      ]);
    });

    it("returns correct values for 2 different days", () => {
      const tuesday = DateFns.addDays(DAY, 1);
      const timeLogDiagram = new WeekdayDiagramDataFactory([
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 1),
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "11:00:00", 8),
        TimeLogTestFactory.testFulfilledTimeLog(tuesday, "09:00:00", 1),
        TimeLogTestFactory.testFulfilledTimeLog(tuesday, "12:00:00", 1),
      ]);

      expect(timeLogDiagram.createData()).toEqual([
        {
          weekday: "Monday",
          weekdayShort: "MON",
          pause: 1 * HOUR,
          overtime: 1 * HOUR,
          work: 8 * HOUR,
        },
        {
          weekday: "Tuesday",
          weekdayShort: "TUE",
          pause: 2 * HOUR,
          overtime: 0,
          work: 2 * HOUR,
        },
      ]);
    });
  });

  describe("getData() over several workdays of one weekday", () => {
    const mondays = [0, 1, 2].map((week) => DateFns.addWeeks(DAY, week));

    it("takes the median of pause, capped work time and overtime", () => {
      const timeLogDiagram = new WeekdayDiagramDataFactory([
        // Monday 1: 6h work, 1h pause
        TimeLogTestFactory.testFulfilledTimeLog(mondays[0], "08:00:00", 3),
        TimeLogTestFactory.testFulfilledTimeLog(mondays[0], "12:00:00", 3),
        // Monday 2: 10h work (2h overtime), no pause
        TimeLogTestFactory.testFulfilledTimeLog(mondays[1], "08:00:00", 10),
        // Monday 3: 9h work (1h overtime), 2h pause
        TimeLogTestFactory.testFulfilledTimeLog(mondays[2], "07:00:00", 4),
        TimeLogTestFactory.testFulfilledTimeLog(mondays[2], "13:00:00", 5),
      ]);

      expect(timeLogDiagram.createData()).toEqual([
        {
          weekday: "Monday",
          weekdayShort: "MON",
          pause: 1 * HOUR,
          overtime: 1 * HOUR,
          work: 8 * HOUR,
        },
      ]);
    });

    it("lists weekdays Monday first", () => {
      const sunday = DateFns.addDays(DAY, 6);
      const wednesday = DateFns.addDays(DAY, 2);
      const timeLogDiagram = new WeekdayDiagramDataFactory([
        TimeLogTestFactory.testFulfilledTimeLog(sunday, "09:00:00", 1),
        TimeLogTestFactory.testFulfilledTimeLog(wednesday, "09:00:00", 1),
        TimeLogTestFactory.testFulfilledTimeLog(DAY, "09:00:00", 1),
      ]);

      expect(timeLogDiagram.createData().map((entry) => entry.weekday)).toEqual(
        ["Monday", "Wednesday", "Sunday"]
      );
    });
  });
});
