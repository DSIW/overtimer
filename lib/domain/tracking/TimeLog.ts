import * as DateFns from "date-fns";

interface Fields {
  id?: number;
  startTime: Date;
  endTime?: Date;
}

export default class TimeLog {
  public readonly id: number | undefined;
  public readonly startTime: Date;
  public readonly endTime?: Date;

  constructor(fields: Fields) {
    this.id = fields.id;
    this.startTime = this.reducePrecision(fields.startTime);
    this.endTime = fields.endTime && this.reducePrecision(fields.endTime);
  }

  static startedNow(now: Date) {
    return new TimeLog({ startTime: now });
  }

  clone() {
    return new TimeLog({
      id: this.id,
      startTime: this.startTime,
      endTime: this.endTime,
    });
  }

  /** A running time log is checked as if it ended now. */
  isValid(now: Date) {
    const end = this.endTime || now;
    const sameDay = DateFns.isSameDay(this.startTime, end);
    return sameDay && this.startTime < end;
  }

  /**
   * Whether a backup may contain this time log. Unlike isValid(), a running
   * one may stem from an earlier day: a timer that was left running.
   */
  isImportable(now: Date) {
    return this.isRunning() ? this.startTime < now : this.isValid(now);
  }

  isEmptyAt(time: Date): boolean {
    return this.reducePrecision(time) <= this.startTime;
  }

  isRunning() {
    return !this.endTime;
  }

  isDone() {
    return !this.isRunning();
  }

  isDeletable(now: Date) {
    return !(this.isRunning() && DateFns.isSameDay(this.startTime, now));
  }

  getElapsedMs(nowDate: Date): number {
    if (this.isDone()) {
      return 0;
    }

    const now = this.reducePrecision(nowDate);
    return +now - +this.startTime;
  }

  getDurationMs(): number {
    if (this.endTime === undefined) {
      return 0;
    }

    return +this.endTime - +this.startTime;
  }

  private reducePrecision(time: Date): Date {
    return DateFns.setMilliseconds(time, 0);
  }
}
