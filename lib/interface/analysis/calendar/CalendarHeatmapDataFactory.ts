import * as DateFns from "date-fns";
import { uniq } from "lodash";
import TimeLog from "../../../domain/TimeLog";
import Workday from "../../../domain/Workday";
import { HOUR } from "../../../domain/time-constants";
import { DAY_KEY_FORMAT } from "../../../domain/date-formats";

export type CalendarDayDto = {
  /** ISO date, e.g. 2024-03-05. */
  date: string;
  /** Row in the grid: 0 = Monday ... 6 = Sunday. */
  weekdayIndex: number;
  /** Time worked that day, undefined without time logs. */
  workedMs?: number;
  /** Difference to the daily target, undefined without time logs. */
  overAndUndertimeMs?: number;
};

export type CalendarMonthLabelDto = {
  /** Column of the week containing the 1st of the month. */
  week: number;
  label: string;
};

export type CalendarYearDto = {
  year: number;
  /** Columns of the grid; each has 7 slots, null outside of the year. */
  weeks: (CalendarDayDto | null)[][];
  months: CalendarMonthLabelDto[];
};

const COLOR_CAP_MS = 3 * HOUR;

/** Signed intensity in [-1, 1]; negative = undertime, positive = overtime. */
export function intensityOf(overAndUndertimeMs: number): number {
  return Math.max(-1, Math.min(1, overAndUndertimeMs / COLOR_CAP_MS));
}

export default class CalendarHeatmapDataFactory {
  constructor(private readonly timeLogs: TimeLog[]) {}

  /** One entry per calendar year with time logs, newest first. */
  createData(): CalendarYearDto[] {
    const workdays = new Map<string, Workday>();
    Workday.fromTimeLogs(this.timeLogs).forEach((workday) =>
      workdays.set(workday.format(DAY_KEY_FORMAT), workday)
    );

    const years = uniq(this.timeLogs.map((it) => it.startTime.getFullYear()));

    return years
      .sort((a, b) => b - a)
      .map((year) => createYear(year, workdays));
  }
}

function createYear(
  year: number,
  workdays: Map<string, Workday>
): CalendarYearDto {
  const first = new Date(year, 0, 1);
  const last = new Date(year, 11, 31);
  const gridStart = DateFns.startOfWeek(first, { weekStartsOn: 1 });
  const weekCount =
    DateFns.differenceInCalendarWeeks(last, first, { weekStartsOn: 1 }) + 1;

  const weeks: (CalendarDayDto | null)[][] = [];
  const months: CalendarMonthLabelDto[] = [];
  for (let week = 0; week < weekCount; week++) {
    const column: (CalendarDayDto | null)[] = [];
    for (let row = 0; row < 7; row++) {
      const day = DateFns.addDays(gridStart, week * 7 + row);
      if (day.getFullYear() !== year) {
        column.push(null);
        continue;
      }
      if (day.getDate() === 1) {
        months.push({ week, label: DateFns.format(day, "MMM") });
      }
      const date = DateFns.format(day, DAY_KEY_FORMAT);
      column.push(createDay(date, row, workdays.get(date)));
    }
    weeks.push(column);
  }

  return { year, weeks, months };
}

function createDay(
  date: string,
  weekdayIndex: number,
  workday: Workday | undefined
): CalendarDayDto {
  if (!workday) return { date, weekdayIndex };
  return {
    date,
    weekdayIndex,
    workedMs: workday.getTotalWorkTimeMs(),
    overAndUndertimeMs: workday.getOverAndUndertimeMs(),
  };
}
