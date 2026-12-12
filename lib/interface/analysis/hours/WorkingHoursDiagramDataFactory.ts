import { groupBy } from "lodash";
import TimeLog from "../../../domain/TimeLog";
import Workday, { Weekday } from "../../../domain/Workday";
import median from "../../../domain/analysis/median";
import { minutesOfDay } from "../../../domain/time-constants";

export type WorkingHoursDiagramEntryDto = {
  weekday: Weekday;
  weekdayShort: string;
  /** Median start of the workday, in minutes since midnight. */
  start: number;
  /** Median end of the workday, in minutes since midnight. */
  end: number;
  /** Floating bar from start to end. */
  range: [number, number];
};

const WEEKDAYS: Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default class WorkingHoursDiagramDataFactory {
  constructor(private readonly timeLogs: TimeLog[]) {}

  createData(): WorkingHoursDiagramEntryDto[] {
    const workdays = Workday.fromTimeLogs(this.timeLogs);
    const byWeekday = groupBy(workdays, (workday) => workday.getWeekday());

    return WEEKDAYS.filter((weekday) => byWeekday[weekday]).map((weekday) => {
      const days = byWeekday[weekday];
      const start = median(days.map((it) => minutesOfDay(it.getStartTime())));
      const end = median(days.map((it) => minutesOfDay(it.getEndTime())));

      return {
        weekday,
        weekdayShort: weekday.substring(0, 3).toUpperCase(),
        start,
        end,
        range: [start, end],
      };
    });
  }
}
