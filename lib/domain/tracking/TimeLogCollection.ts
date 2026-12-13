import TimeLog from "./TimeLog";
import { groupBy } from "lodash";
import * as DateFns from "date-fns";
import { DAY_KEY_FORMAT } from "../shared/date-formats";

export default class TimeLogCollection {
  constructor(private readonly timeLogs: TimeLog[]) {}

  getAll() {
    return this.timeLogs;
  }

  getStartTimes() {
    return this.timeLogs.map((timeLog) => timeLog.startTime);
  }

  getEndTimes() {
    return this.timeLogs.map((timeLog) => timeLog.endTime || 0);
  }

  groupedByDay() {
    return groupBy(this.timeLogs, (timeLog) => {
      return DateFns.format(timeLog.startTime, DAY_KEY_FORMAT);
    });
  }

  sorted() {
    return [...this.timeLogs].sort((a, b) =>
      DateFns.isBefore(a.startTime, b.startTime) ? -1 : 1
    );
  }
}
