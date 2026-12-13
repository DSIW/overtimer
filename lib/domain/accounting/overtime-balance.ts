import * as DateFns from "date-fns";
import { sum } from "lodash";
import TimeLog from "../tracking/TimeLog";
import Workday from "./Workday";

/**
 * Overtime over all worked days, i.e. days with at least one done time log.
 * Past days count fully (over- and undertime); today is unfinished, so it
 * counts only once it exceeds the daily target.
 */
export function overtimeBalanceMs(timeLogs: TimeLog[], now: Date): number {
  const workdays = Workday.fromTimeLogs(
    timeLogs.filter((timeLog) => timeLog.isDone())
  );

  return sum(workdays.map((workday) => countedOvertimeMs(workday, now)));
}

/** What a workday adds to the balance. */
export function countedOvertimeMs(workday: Workday, now: Date): number {
  return DateFns.isSameDay(workday.getStartTime(), now)
    ? workday.getOvertimeMs()
    : workday.getOverAndUndertimeMs();
}
