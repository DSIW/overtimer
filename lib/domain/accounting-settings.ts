import { withTime } from "./date-helpers";
import { HOUR } from "./time-units";

export const DAILY_TARGET_MS = 8 * HOUR;

export function todayWorkdayEnd(now: Date) {
  return withTime(now, "17:00:00");
}
