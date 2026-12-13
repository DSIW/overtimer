import { withTime } from "./date-helpers";
import { HOUR } from "./time-units";

export const DAILY_TARGET_MS = 8 * HOUR;

export function todayWorkdayEnd() {
  return withTime(new Date(), "17:00:00");
}
