import * as DateFns from "date-fns";
import { sum } from "lodash";
import TimeLog from "../tracking/TimeLog";
import { DAILY_TARGET_MS } from "./accounting-settings";
import { withTime } from "../shared/date-helpers";

const PAUSE_WINDOW_START = "06:00:00";
const PAUSE_WINDOW_END = "17:00:00";

/**
 * What the timer shows: the remaining work time of today (or the overtime once
 * overdue), the pause since the last stop and the forecast end. Expects the
 * time logs newest first.
 */
export function timerState(timeLogs: TimeLog[], now: Date) {
  const isToday = (timeLog: TimeLog) =>
    DateFns.isSameDay(timeLog.startTime, now);
  const todayLogs = timeLogs.filter(isToday);
  const current = timeLogs.find((timeLog) => timeLog.isRunning());
  // a running log forgotten from a previous day must not count for today
  const currentToday = todayLogs.find((timeLog) => timeLog === current);

  const remainingMs = DAILY_TARGET_MS - workedMs(todayLogs, currentToday, now);

  const isRunning = current !== undefined;
  const isOverdue = remainingMs <= 0;
  const value = Math.abs(remainingMs);

  // Only a timer running since today can be forecast: the target is reached
  // once the remaining work time has passed without a further pause.
  const endForecast =
    currentToday && !isOverdue ? new Date(+now + remainingMs) : undefined;

  return {
    isRunning,
    value,
    percentage: isOverdue ? 100 : (value / DAILY_TARGET_MS) * 100,
    isOverdue,
    endForecast,
    pauseMs: isRunning || isOverdue ? undefined : pauseMs(todayLogs, now),
  };
}

function workedMs(
  todayLogs: TimeLog[],
  currentToday: TimeLog | undefined,
  now: Date
): number {
  const doneMs = sum(todayLogs.map((timeLog) => timeLog.getDurationMs()));
  return doneMs + (currentToday ? currentToday.getElapsedMs(now) : 0);
}

/**
 * Time since the last stop today. Only defined within the pause window and if
 * there is a finished time log today.
 */
function pauseMs(todayLogs: TimeLog[], now: Date): number | undefined {
  const isWithinWindow =
    now >= withTime(now, PAUSE_WINDOW_START) &&
    now < withTime(now, PAUSE_WINDOW_END);
  const endTimes = todayLogs
    .filter((timeLog) => timeLog.isDone())
    .map((timeLog) => +timeLog.endTime!);

  if (!isWithinWindow || endTimes.length === 0) {
    return undefined;
  }

  return Math.max(0, +now - Math.max(...endTimes));
}
