import * as DateFns from "date-fns";
import TimeLog from "./TimeLog";

// Times are compared by the minute, as they are edited. A running time log is
// open-ended: it occupies the rest of its day.
function span(timeLog: TimeLog): [number, number] {
  const end = timeLog.endTime
    ? DateFns.startOfMinute(timeLog.endTime)
    : DateFns.startOfDay(DateFns.addDays(timeLog.startTime, 1));
  return [+DateFns.startOfMinute(timeLog.startTime), +end];
}

/** Whether two time logs share any time; touching ends do not count. */
export function overlaps(a: TimeLog, b: TimeLog): boolean {
  const [aStart, aEnd] = span(a);
  const [bStart, bEnd] = span(b);
  return aStart < bEnd && bStart < aEnd;
}

/** Whether a time log overlaps another one. Its stored version is ignored. */
export function overlapsAny(timeLog: TimeLog, others: TimeLog[]): boolean {
  return others.some(
    (other) =>
      other !== timeLog &&
      (timeLog.id === undefined || other.id !== timeLog.id) &&
      overlaps(timeLog, other)
  );
}
