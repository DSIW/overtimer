import TimeLog from "../tracking/TimeLog";
import * as DateFns from "date-fns";
import TimeLogCollection from "../tracking/TimeLogCollection";
import { sum } from "lodash";
import { DAILY_TARGET_MS } from "./accounting-settings";

export type Weekday =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export default class Workday {
  private collection: TimeLogCollection;

  constructor(private readonly timeLogs: TimeLog[]) {
    this.validate(timeLogs);
    this.collection = new TimeLogCollection(timeLogs);
  }

  static fromTimeLogs(timeLogs: TimeLog[]): Workday[] {
    const groups = new TimeLogCollection(timeLogs).groupedByDay();

    return Object.entries(groups).map(([_date, timeLogs]) => {
      return new Workday(timeLogs);
    });
  }

  getWeekday(): Weekday {
    return this.format("EEEE") as Weekday;
  }

  format(pattern: string): string {
    return DateFns.format(this.timeLogs[0].startTime, pattern);
  }

  getStartTime() {
    return DateFns.min(this.collection.getStartTimes());
  }

  getEndTime() {
    return DateFns.max(this.collection.getEndTimes());
  }

  getTotalWorkTimeMs(): number {
    return sum(this.collection.getAll().map((it) => it.getDurationMs()));
  }

  getCappedTotalWorkTimeMs(): number {
    return Math.min(this.getTotalWorkTimeMs(), DAILY_TARGET_MS);
  }

  getOvertimeMs(): number {
    return Math.max(this.getTotalWorkTimeMs() - DAILY_TARGET_MS, 0);
  }

  hasOvertime() {
    return this.getOvertimeMs() > 0;
  }

  getOverAndUndertimeMs(): number {
    return this.getTotalWorkTimeMs() - DAILY_TARGET_MS;
  }

  getPauseMs() {
    const sorted = this.collection.sorted();

    let sum = 0;
    for (let i = 1; i < sorted.length; i++) {
      const currentTimeLog = sorted[i];
      const prevTimeLog = sorted[i - 1];

      const endTime = prevTimeLog.endTime;
      if (endTime === undefined) {
        throw new Error(
          "Pause can only be calculated if previous timelog is done"
        );
      }

      sum = sum + +currentTimeLog.startTime - +endTime;
    }

    return sum;
  }

  /** Number of breaks: gaps between consecutive time logs of the day. */
  getBreakCount(): number {
    return this.timeLogs.length - 1;
  }

  /** Duration of the longest single time log (uninterrupted stretch). */
  getLongestStretchMs(): number {
    return Math.max(...this.timeLogs.map((it) => it.getDurationMs()));
  }

  private validate(timeLogs: TimeLog[]) {
    if (timeLogs.length === 0) {
      throw new Error(`Workday can't be created, because timelogs are empty`);
    }

    if (!timeLogs.every((timeLog) => timeLog.isDone())) {
      throw new Error(
        `Workday can't be created, because some timelog is running`
      );
    }

    const startTimes = this.timeLogs.map((timeLogs) => timeLogs.startTime);
    if (
      !startTimes.every((timeLog) =>
        DateFns.isSameDay(timeLog, timeLogs[0].startTime)
      )
    ) {
      throw new Error(
        `Workday can't be created, because multiple days are used`
      );
    }
  }
}
