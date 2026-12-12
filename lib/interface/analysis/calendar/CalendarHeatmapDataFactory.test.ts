import * as DateFns from "date-fns";
import TimeLogTestFactory from "../../../domain/TimeLogTestFactory";
import CalendarHeatmapDataFactory, {
  intensityOf,
} from "./CalendarHeatmapDataFactory";

const HOUR = 3600000;

function log(day: string, hours: number, start = "08:00:00") {
  return TimeLogTestFactory.testFulfilledTimeLog(
    DateFns.parseISO(day),
    start,
    hours
  );
}

function create(...logs: ReturnType<typeof log>[]) {
  return new CalendarHeatmapDataFactory(logs).createData();
}

describe("CalendarHeatmapDataFactory", () => {
  it("returns no data without time logs", () => {
    expect(create()).toEqual([]);
  });

  it("creates one grid per year, newest first", () => {
    const data = create(log("2023-05-02", 8), log("2024-05-02", 8));
    expect(data.map((it) => it.year)).toEqual([2024, 2023]);
  });

  it("starts the week on Monday when the year starts on a Monday", () => {
    // 2024-01-01 is a Monday
    const [year] = create(log("2024-03-05", 8));
    expect(year.weeks[0][0]?.date).toBe("2024-01-01");
    expect(year.weeks).toHaveLength(53);
    expect(year.weeks[52].map((it) => it?.date ?? null)).toEqual([
      "2024-12-30",
      "2024-12-31",
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it("pads the first column when the year starts on a Sunday", () => {
    // 2023-01-01 is a Sunday
    const [year] = create(log("2023-03-06", 8));
    expect(year.weeks[0].map((it) => it?.date ?? null)).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
      "2023-01-01",
    ]);
    expect(year.weeks[1][0]?.date).toBe("2023-01-02");
    expect(year.weeks[0][6]?.weekdayIndex).toBe(6);
  });

  it("pads the first column when the year starts on a Wednesday", () => {
    // 2025-01-01 is a Wednesday
    const [year] = create(log("2025-03-03", 8));
    expect(year.weeks[0].map((it) => it?.weekdayIndex ?? null)).toEqual([
      null,
      null,
      2,
      3,
      4,
      5,
      6,
    ]);
  });

  it("has 366 cells in a leap year and 365 otherwise", () => {
    const data = create(log("2024-03-05", 8), log("2023-03-05", 8));
    const count = (i: number) => data[i].weeks.flat().filter(Boolean).length;
    expect(count(0)).toBe(366);
    expect(count(1)).toBe(365);
    expect(data[0].weeks.flat().some((it) => it?.date === "2024-02-29")).toBe(
      true
    );
  });

  it("maps over- and undertime and leaves other days empty", () => {
    const [year] = create(log("2024-03-05", 10), log("2024-03-06", 6));
    const byDate = Object.fromEntries(
      year.weeks.flat().flatMap((it) => (it ? [[it.date, it]] : []))
    );

    expect(byDate["2024-03-05"]).toMatchObject({
      workedMs: 10 * HOUR,
      overAndUndertimeMs: 2 * HOUR,
    });
    expect(byDate["2024-03-06"].overAndUndertimeMs).toBe(-2 * HOUR);
    expect(byDate["2024-03-07"].overAndUndertimeMs).toBeUndefined();
  });

  it("sums several time logs of one day", () => {
    const [year] = create(
      log("2024-03-05", 4, "08:00:00"),
      log("2024-03-05", 4, "13:00:00")
    );
    const day = year.weeks.flat().find((it) => it?.date === "2024-03-05");
    expect(day?.overAndUndertimeMs).toBe(0);
  });

  it("labels each month at its first week", () => {
    const [year] = create(log("2024-03-05", 8));
    expect(year.months).toHaveLength(12);
    expect(year.months[0]).toEqual({ week: 0, label: "Jan" });
    expect(year.months[1]).toEqual({ week: 4, label: "Feb" });
  });

  it("caps the colour intensity at 3 hours", () => {
    expect(intensityOf(0)).toBe(0);
    expect(intensityOf(1.5 * HOUR)).toBe(0.5);
    expect(intensityOf(10 * HOUR)).toBe(1);
    expect(intensityOf(-10 * HOUR)).toBe(-1);
  });
});
