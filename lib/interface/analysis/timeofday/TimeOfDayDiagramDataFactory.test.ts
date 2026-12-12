import { vi } from "vitest";
import * as DateFns from "date-fns";
import TimeLog from "../../../domain/TimeLog";
import TimeLogTestFactory from "../../../domain/TimeLogTestFactory";
import TimeOfDayDiagramDataFactory, {
  TimeOfDayDiagramDto,
} from "./TimeOfDayDiagramDataFactory";

const MONDAY = DateFns.parseISO("2022-08-01");
const NEXT_MONDAY = DateFns.parseISO("2022-08-08");
const TUESDAY = DateFns.parseISO("2022-08-02");

function cell(data: TimeOfDayDiagramDto, weekday: string, hour: number) {
  return data.cells.find((c) => c.weekday === weekday && c.hour === hour)!;
}

describe("TimeOfDayDiagramDataFactory", () => {
  it("returns no data without time logs", () => {
    expect(new TimeOfDayDiagramDataFactory([]).createData()).toEqual({
      hours: [],
      cells: [],
    });
  });

  it("ignores running time logs", () => {
    const data = new TimeOfDayDiagramDataFactory([
      TimeLogTestFactory.testRunningTimeLog(MONDAY),
    ]).createData();
    expect(data.cells).toEqual([]);
  });

  it("splits a time log at hour boundaries", () => {
    const data = new TimeOfDayDiagramDataFactory([
      new TimeLog({
        startTime: DateFns.parseISO("2022-08-01T08:30:00"),
        endTime: DateFns.parseISO("2022-08-01T10:15:00"),
      }),
    ]).createData();

    expect(data.hours).toEqual([8, 9, 10]);
    expect(cell(data, "Monday", 8).minutes).toBe(30);
    expect(cell(data, "Monday", 9).minutes).toBe(60);
    expect(cell(data, "Monday", 10).minutes).toBe(15);
    expect(cell(data, "Monday", 9).intensity).toBe(1);
    expect(cell(data, "Monday", 8).intensity).toBe(0.5);
    expect(cell(data, "Tuesday", 9).minutes).toBe(0);
    expect(data.cells).toHaveLength(3 * 7);
  });

  it("adds nothing to the next hour for a log ending on the hour", () => {
    const data = new TimeOfDayDiagramDataFactory([
      TimeLogTestFactory.testFulfilledTimeLog(MONDAY, "08:00:00", 1),
    ]).createData();
    expect(data.hours).toEqual([8]);
  });

  it("handles the repeated hour at the end of daylight saving time", () => {
    vi.stubEnv("TZ", "Europe/Berlin");
    // 02:30 CEST to 03:30 CET, two hours of elapsed time.
    const data = new TimeOfDayDiagramDataFactory([
      new TimeLog({
        startTime: new Date("2022-10-30T00:30:00Z"),
        endTime: new Date("2022-10-30T02:30:00Z"),
      }),
    ]).createData();
    vi.unstubAllEnvs();

    expect(cell(data, "Sunday", 2).minutes).toBe(90);
    expect(cell(data, "Sunday", 3).minutes).toBe(30);
  });

  it("sums the same weekday and hour over several days", () => {
    const data = new TimeOfDayDiagramDataFactory([
      TimeLogTestFactory.testFulfilledTimeLog(MONDAY, "09:00:00", 1),
      TimeLogTestFactory.testFulfilledTimeLog(NEXT_MONDAY, "09:00:00", 1),
      TimeLogTestFactory.testFulfilledTimeLog(TUESDAY, "09:00:00", 1),
    ]).createData();
    expect(cell(data, "Monday", 9).minutes).toBe(120);
    expect(cell(data, "Tuesday", 9).minutes).toBe(60);
    expect(cell(data, "Tuesday", 9).intensity).toBe(0.5);
  });
});
