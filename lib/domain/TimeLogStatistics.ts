import TimeLog from "./TimeLog";
import * as DateFns from "date-fns";
import { MONDAY } from "./time-units";
import { overtimeBalanceMs } from "./overtime-balance";
import TimeLogCollection from "./TimeLogCollection";

export default class TimeLogStatistics {
  constructor(
    private readonly timeLogs: TimeLog[],
    private readonly nowDate: Date = new Date()
  ) {}

  getTotalOvertimeMs() {
    return overtimeBalanceMs(this.timeLogs, this.nowDate);
  }

  getWeeklyOvertimeMs() {
    const thisWeekTimeLogs = this.timeLogs.filter((timeLog) =>
      DateFns.isSameWeek(timeLog.startTime, this.nowDate, {
        weekStartsOn: MONDAY,
      })
    );
    return overtimeBalanceMs(thisWeekTimeLogs, this.nowDate);
  }

  getDays() {
    const byDay = new TimeLogCollection(this.timeLogs).groupedByDay();
    return Object.keys(byDay).length;
  }
}
