import * as DateFns from "date-fns";
import Workday from "../Workday";
import median from "./median";

export default class StreakStatistics {
  private readonly streaks: { current: number; longest: number };

  constructor(
    private readonly workdays: Workday[],
    private readonly now: Date = new Date()
  ) {
    this.streaks = this.calculateStreaks();
  }

  getCurrentStreak(): number {
    return this.streaks.current;
  }

  getLongestStreak(): number {
    return this.streaks.longest;
  }

  /** Population standard deviation of the daily work time in ms. */
  getWorkTimeDeviationMs(): number {
    const times = this.workdays.map((it) => it.getTotalWorkTimeMs());
    if (times.length === 0) {
      return 0;
    }

    const mean = times.reduce((a, b) => a + b, 0) / times.length;
    const variance =
      times.reduce((a, b) => a + (b - mean) ** 2, 0) / times.length;
    return Math.sqrt(variance);
  }

  /** Share (0..1) of workdays ending later than the median end time of day. */
  getLateEndShare(): number | undefined {
    if (this.workdays.length === 0) {
      return undefined;
    }

    const ends = this.workdays.map((it) => minutesOfDay(it.getEndTime()));
    const medianEnd = median(ends);
    return ends.filter((it) => it > medianEnd).length / ends.length;
  }

  private calculateStreaks() {
    const reachedTarget = new Map<number, boolean>();
    for (const workday of this.workdays) {
      reachedTarget.set(
        +DateFns.startOfDay(workday.getStartTime()),
        workday.getOverAndUndertimeMs() >= 0
      );
    }

    if (reachedTarget.size === 0) {
      return { current: 0, longest: 0 };
    }

    const today = DateFns.startOfDay(this.now);
    const days = Array.from(reachedTarget.keys());
    const first = new Date(Math.min(...days));
    const last = new Date(Math.max(...days, +today));

    let current = 0;
    let longest = 0;
    for (let day = first; day <= last; day = DateFns.addDays(day, 1)) {
      if (reachedTarget.get(+day)) {
        current++;
        longest = Math.max(longest, current);
      } else if (!DateFns.isWeekend(day) && !DateFns.isSameDay(day, today)) {
        current = 0;
      }
    }

    return { current, longest };
  }
}

function minutesOfDay(date: Date): number {
  return DateFns.differenceInMinutes(date, DateFns.startOfDay(date));
}
