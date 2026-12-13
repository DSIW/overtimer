import * as DateFns from "date-fns";
import OvertimeForecast from "./OvertimeForecast";
import TimeLogTestFactory from "../tracking/TimeLogTestFactory";
import { HOUR } from "../shared/time-units";

// Friday, 2022-08-12; weeks start on Monday
const NOW = DateFns.parseISO("2022-08-12T18:00:00");

// one worked day on the Monday of the given week
function day(weeksAgo: number, hours: number) {
  const date = DateFns.subWeeks(DateFns.parseISO("2022-08-08"), weeksAgo);
  return TimeLogTestFactory.testFulfilledTimeLog(date, "08:00:00", hours);
}

describe("OvertimeForecast", () => {
  it("handles no data", () => {
    const forecast = new OvertimeForecast([], NOW);

    expect(forecast.getBalanceMs()).toBe(0);
    expect(forecast.getAverageWeeklyOvertimeMs()).toBe(0);
    expect(forecast.getWeeksWithData()).toBe(0);
    expect(forecast.hasProjection()).toBe(false);
    expect(forecast.getProjectedBalanceMs()).toBeUndefined();
  });

  it("expresses overtime as days off", () => {
    expect(OvertimeForecast.toDaysOff(20 * HOUR)).toBe(2.5);
    expect(OvertimeForecast.toDaysOff(-4 * HOUR)).toBe(-0.5);
  });

  it("uses the total overtime as balance", () => {
    const forecast = new OvertimeForecast([day(1, 10), day(2, 9)], NOW);

    expect(forecast.getBalanceMs()).toBe(3 * HOUR);
  });

  it("projects the balance 4 weeks ahead from the weekly average", () => {
    // +2h, +1h -> average 1.5h per week, balance 3h
    const forecast = new OvertimeForecast([day(1, 10), day(2, 9)], NOW);

    expect(forecast.getAverageWeeklyOvertimeMs()).toBe(1.5 * HOUR);
    expect(forecast.getProjectedBalanceMs()).toBe(9 * HOUR);
  });

  it("has no projection with less than 2 weeks of data", () => {
    const forecast = new OvertimeForecast([day(1, 10)], NOW);

    expect(forecast.getAverageWeeklyOvertimeMs()).toBe(2 * HOUR);
    expect(forecast.hasProjection()).toBe(false);
    expect(forecast.getProjectedBalanceMs()).toBeUndefined();
  });

  it("supports a negative balance", () => {
    const forecast = new OvertimeForecast([day(1, 6), day(2, 7)], NOW);

    expect(forecast.getBalanceMs()).toBe(-3 * HOUR);
    expect(forecast.getProjectedBalanceMs()).toBe(-9 * HOUR);
  });

  it("only averages the last 8 weeks with worked days", () => {
    const recent = [1, 2, 3, 4, 5, 6, 7, 8].map((w) => day(w, 9));
    const old = [day(9, 16), day(10, 16)];
    const forecast = new OvertimeForecast([...recent, ...old], NOW);

    expect(forecast.getWeeksWithData()).toBe(8);
    expect(forecast.getAverageWeeklyOvertimeMs()).toBe(HOUR);
  });

  it("skips calendar weeks without worked days", () => {
    const forecast = new OvertimeForecast([day(1, 10), day(5, 8)], NOW);

    expect(forecast.getWeeksWithData()).toBe(2);
    expect(forecast.getAverageWeeklyOvertimeMs()).toBe(HOUR);
  });

  it("counts today only once above the target", () => {
    const today = TimeLogTestFactory.testFulfilledTimeLog(
      DateFns.parseISO("2022-08-12"),
      "08:00:00",
      6
    );
    const forecast = new OvertimeForecast([today, day(1, 9)], NOW);

    expect(forecast.getBalanceMs()).toBe(HOUR);
  });
});
