import * as DateFns from "date-fns";
import { MONDAY } from "./time-units";

type TimeRangeOption =
  | { id: string; kind: "weeks"; weeks: number }
  | { id: string; kind: "yearToDate" }
  | { id: string; kind: "quarter"; quarter: 1 | 2 | 3 | 4 };

const TIME_RANGE_OPTIONS: TimeRangeOption[] = [
  { id: "w4", kind: "weeks", weeks: 4 },
  { id: "w8", kind: "weeks", weeks: 8 },
  { id: "w12", kind: "weeks", weeks: 12 },
  { id: "w26", kind: "weeks", weeks: 26 },
  { id: "w52", kind: "weeks", weeks: 52 },
  { id: "ytd", kind: "yearToDate" },
  { id: "q1", kind: "quarter", quarter: 1 },
  { id: "q2", kind: "quarter", quarter: 2 },
  { id: "q3", kind: "quarter", quarter: 3 },
  { id: "q4", kind: "quarter", quarter: 4 },
];

export const DEFAULT_TIME_RANGE_OPTION_ID = "w8";

export function visibleTimeRangeOptions(today = new Date()): TimeRangeOption[] {
  const currentQuarter = DateFns.getQuarter(today);
  return TIME_RANGE_OPTIONS.filter(
    (option) => option.kind !== "quarter" || option.quarter <= currentQuarter
  );
}

export function startOfLastWeeks(weeks: number, today = new Date()): Date {
  const recentLimitDate = DateFns.subWeeks(today, weeks);
  return DateFns.startOfWeek(recentLimitDate, { weekStartsOn: MONDAY });
}

export function startOfTimeRange(
  optionId: string = DEFAULT_TIME_RANGE_OPTION_ID,
  today = new Date()
): Date {
  const option =
    TIME_RANGE_OPTIONS.find((candidate) => candidate.id === optionId) ??
    TIME_RANGE_OPTIONS.find(
      (candidate) => candidate.id === DEFAULT_TIME_RANGE_OPTION_ID
    )!;

  switch (option.kind) {
    case "weeks":
      return startOfLastWeeks(option.weeks, today);
    case "yearToDate":
      return DateFns.startOfYear(today);
    case "quarter":
      return DateFns.startOfQuarter(DateFns.setQuarter(today, option.quarter));
  }
}

// Only quarters are bounded; all other ranges run until now.
export function endOfTimeRange(
  optionId: string = DEFAULT_TIME_RANGE_OPTION_ID,
  today = new Date()
): Date | undefined {
  const option = TIME_RANGE_OPTIONS.find(
    (candidate) => candidate.id === optionId
  );

  if (option?.kind !== "quarter") {
    return undefined;
  }

  return DateFns.endOfQuarter(DateFns.setQuarter(today, option.quarter));
}
