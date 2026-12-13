import Workday from "../accounting/Workday";
import median from "./median";

export default class BreakStatistics {
  constructor(private readonly workdays: Workday[]) {}

  hasData(): boolean {
    return this.workdays.length > 0;
  }

  /** Median pause per workday, only over workdays with at least one break. */
  getMedianPauseMs(): number {
    const pauses = this.workdays
      .filter((workday) => workday.getBreakCount() > 0)
      .map((workday) => workday.getPauseMs());

    return this.medianOrZero(pauses);
  }

  /** Median number of breaks per workday, over all workdays. */
  getMedianBreakCount(): number {
    return this.medianOrZero(
      this.workdays.map((workday) => workday.getBreakCount())
    );
  }

  getMedianLongestStretchMs(): number {
    return this.medianOrZero(
      this.workdays.map((workday) => workday.getLongestStretchMs())
    );
  }

  getMaxLongestStretchMs(): number {
    return Math.max(
      0,
      ...this.workdays.map((workday) => workday.getLongestStretchMs())
    );
  }

  private medianOrZero(values: number[]): number {
    return values.length === 0 ? 0 : median(values);
  }
}
