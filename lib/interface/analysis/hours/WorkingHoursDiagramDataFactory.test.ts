import * as DateFns from "date-fns";
import { vi } from "vitest";
import TimeLogTestFactory from "../../../domain/TimeLogTestFactory";
import WorkingHoursDiagramDataFactory from "./WorkingHoursDiagramDataFactory";

const MONDAY = DateFns.parseISO("2022-08-01");
const NEXT_MONDAY = DateFns.parseISO("2022-08-08");
const TUESDAY = DateFns.parseISO("2022-08-02");

describe("WorkingHoursDiagramDataFactory", () => {
  it("returns no data without time logs", () => {
    expect(new WorkingHoursDiagramDataFactory([]).createData()).toEqual([]);
  });

  it("spans from the first start to the last end of a workday", () => {
    const data = new WorkingHoursDiagramDataFactory([
      TimeLogTestFactory.testFulfilledTimeLog(MONDAY, "08:30:00", 4),
      TimeLogTestFactory.testFulfilledTimeLog(MONDAY, "13:00:00", 4),
    ]).createData();

    expect(data).toEqual([
      {
        weekday: "Monday",
        weekdayShort: "MON",
        start: 8 * 60 + 30,
        end: 17 * 60,
        range: [8 * 60 + 30, 17 * 60],
      },
    ]);
  });

  it("reads the wall clock on a daylight saving change day", () => {
    vi.stubEnv("TZ", "Europe/Berlin");
    // clocks jump from 02:00 to 03:00
    const data = new WorkingHoursDiagramDataFactory([
      TimeLogTestFactory.testFulfilledTimeLog(
        DateFns.parseISO("2026-03-29"),
        "09:00:00",
        8
      ),
    ]).createData();

    expect(data[0].range).toEqual([9 * 60, 17 * 60]);
    vi.unstubAllEnvs();
  });

  it("uses the median over all workdays of a weekday", () => {
    const data = new WorkingHoursDiagramDataFactory([
      TimeLogTestFactory.testFulfilledTimeLog(MONDAY, "08:00:00", 8),
      TimeLogTestFactory.testFulfilledTimeLog(NEXT_MONDAY, "10:00:00", 8),
    ]).createData();

    expect(data[0].start).toBe(9 * 60);
    expect(data[0].end).toBe(17 * 60);
  });

  it("lists weekdays Monday first and skips days without logs", () => {
    const data = new WorkingHoursDiagramDataFactory([
      TimeLogTestFactory.testFulfilledTimeLog(TUESDAY, "09:00:00", 8),
      TimeLogTestFactory.testFulfilledTimeLog(MONDAY, "09:00:00", 8),
    ]).createData();

    expect(data.map((it) => it.weekdayShort)).toEqual(["MON", "TUE"]);
  });
});
