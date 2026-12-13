import * as DateFns from "date-fns";
import TimeLog from "./TimeLog";
import TimeLogStatistics from "./TimeLogStatistics";
import { DAILY_TARGET_MS } from "./accounting-settings";
import { MONDAY } from "./time-units";

const FORECAST_AVERAGE_WEEKS = 8;
const FORECAST_MIN_WEEKS = 2;
const FORECAST_HORIZON_WEEKS = 4;

export default class OvertimeForecast {
  constructor(
    private readonly doneTimeLogs: TimeLog[],
    private readonly nowDate: Date = new Date()
  ) {}

  getBalanceMs(): number {
    return new TimeLogStatistics(
      this.doneTimeLogs,
      this.nowDate
    ).getTotalOvertimeMs();
  }

  static toDaysOff(milliseconds: number): number {
    return milliseconds / DAILY_TARGET_MS;
  }

  /** Number of calendar weeks (max. 8) containing worked days. */
  getWeeksWithData(): number {
    return this.getRecentWeekLogs().length;
  }

  /** Average overtime of the last 8 calendar weeks that contain worked days. */
  getAverageWeeklyOvertimeMs(): number {
    const weeks = this.getRecentWeekLogs();
    if (weeks.length === 0) {
      return 0;
    }

    const total = weeks.reduce(
      (sum, weekLogs) =>
        sum +
        new TimeLogStatistics(weekLogs, this.nowDate).getTotalOvertimeMs(),
      0
    );
    return total / weeks.length;
  }

  hasProjection(): boolean {
    return this.getWeeksWithData() >= FORECAST_MIN_WEEKS;
  }

  /** Balance in 4 weeks if the weekly average continues; undefined without enough data. */
  getProjectedBalanceMs(): number | undefined {
    if (!this.hasProjection()) {
      return undefined;
    }
    return (
      this.getBalanceMs() +
      FORECAST_HORIZON_WEEKS * this.getAverageWeeklyOvertimeMs()
    );
  }

  private getRecentWeekLogs(): TimeLog[][] {
    const byWeek = new Map<number, TimeLog[]>();
    for (const timeLog of this.doneTimeLogs) {
      const week = +DateFns.startOfWeek(timeLog.startTime, {
        weekStartsOn: MONDAY,
      });
      byWeek.set(week, [...(byWeek.get(week) ?? []), timeLog]);
    }

    return Array.from(byWeek.entries())
      .sort(([a], [b]) => b - a)
      .slice(0, FORECAST_AVERAGE_WEEKS)
      .map(([, logs]) => logs);
  }
}
