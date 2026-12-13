import TimeLog from "./TimeLog";
import * as DateFns from "date-fns";
import { DAILY_TARGET_MS } from "./accounting-settings";
import { MONDAY } from "./time-units";
import { withTime } from "./date-helpers";
import { overtimeBalanceMs } from "./overtime-balance";
import TimeLogCollection from "./TimeLogCollection";

const PAUSE_WINDOW_START = "06:00:00";
const PAUSE_WINDOW_END = "17:00:00";

export default class TimeLogStatistics {
  constructor(
    private readonly timeLogs: TimeLog[],
    private readonly nowDate: Date = new Date()
  ) {
    this.isToday = this.isToday.bind(this);
  }

  getTotalOvertimeMs() {
    return overtimeBalanceMs(this.timeLogs, this.nowDate);
  }

  getWeeklyOvertimeMs() {
    const thisWeekTimeLogs = this.timeLogs.filter((timeLog) =>
      this.isThisWeek(timeLog)
    );
    return new TimeLogStatistics(
      thisWeekTimeLogs,
      this.nowDate
    ).getTotalOvertimeMs();
  }

  getTimerValues() {
    const currentTimeLog = this.getCurrentTimeLog();

    const totalWorkTimeMs = this.getTotalWorkTimeMs();
    const workTimeMs = this.getCurrentWorkTimeMs();

    const isOverdue = workTimeMs <= 0;

    const value = Math.abs(workTimeMs);

    const isRunning = currentTimeLog?.isRunning() || false;

    const percentage = isOverdue ? 100 : (value / totalWorkTimeMs) * 100;

    // Only a timer running since today can be forecast: the target is reached
    // once the remaining work time has passed without a further pause.
    const endForecast =
      currentTimeLog && this.isToday(currentTimeLog) && !isOverdue
        ? new Date(+this.nowDate + workTimeMs)
        : undefined;

    return {
      isRunning,
      value,
      percentage,
      isOverdue,
      endForecast,
      pauseMs: isRunning || isOverdue ? undefined : this.getCurrentPauseMs(),
    };
  }

  getDays() {
    const byDay = new TimeLogCollection(this.timeLogs).groupedByDay();
    return Object.keys(byDay).length;
  }

  /**
   * Time since the last stop today. Only defined within the pause window and
   * if there is a finished time log today.
   */
  private getCurrentPauseMs(): number | undefined {
    const windowStart = withTime(this.nowDate, PAUSE_WINDOW_START);
    const windowEnd = withTime(this.nowDate, PAUSE_WINDOW_END);
    if (this.nowDate < windowStart || this.nowDate >= windowEnd) {
      return undefined;
    }

    const endTimes = this.timeLogs
      .filter(this.isToday)
      .filter(this.isDone)
      .map((timeLog) => +timeLog.endTime!);
    if (endTimes.length === 0) {
      return undefined;
    }

    return Math.max(0, +this.nowDate - Math.max(...endTimes));
  }

  private getTotalWorkTimeMs() {
    return DAILY_TARGET_MS;
  }

  private isDone(timeLog: TimeLog): boolean {
    return timeLog.isDone();
  }

  // expects the time logs newest first
  private getCurrentTimeLog(): TimeLog | undefined {
    return this.timeLogs.find((timeLog) => timeLog.isRunning());
  }

  private getCurrentWorkTimeMs() {
    const currentTimeLog = this.getCurrentTimeLog();
    // a running log forgotten from a previous day must not count for today
    const elapsedMs =
      (currentTimeLog &&
        this.isToday(currentTimeLog) &&
        currentTimeLog.getElapsedMs(this.nowDate)) ||
      0;

    const todayTotalMs = this.getTodayTotalMs();
    const totalWorkMs = this.getTotalWorkTimeMs();
    const workTimeMs = totalWorkMs - (todayTotalMs + elapsedMs);

    return workTimeMs;
  }

  private getTodayTotalMs() {
    const durations = this.timeLogs
      .filter(this.isToday)
      .map((timeLog) => timeLog.getDurationMs());

    return this.sum(durations);
  }

  private sum(nums: number[]): number {
    return nums.reduce((sum, val) => sum + val, 0);
  }

  private isToday(timeLog: TimeLog): boolean {
    return DateFns.isSameDay(timeLog.startTime, this.nowDate);
  }

  private isThisWeek(timeLog: TimeLog): boolean {
    return DateFns.isSameWeek(timeLog.startTime, this.nowDate, {
      weekStartsOn: MONDAY,
    });
  }
}
