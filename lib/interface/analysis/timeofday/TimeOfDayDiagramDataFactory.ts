import * as DateFns from "date-fns";
import TimeLog from "../../../domain/TimeLog";
import { Weekday } from "../../../domain/Workday";

export type TimeOfDayCellDto = {
  weekday: Weekday;
  weekdayShort: string;
  /** Clock hour of the day (0-23). */
  hour: number;
  /** Total minutes worked in this hour on this weekday. */
  minutes: number;
  /** Minutes relative to the largest cell (0-1). */
  intensity: number;
};

export type TimeOfDayDiagramDto = {
  /** Hours from the earliest to the latest hour with data. */
  hours: number[];
  /** One cell per weekday (Monday first) and hour, hour-major. */
  cells: TimeOfDayCellDto[];
};

const WEEKDAYS: Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default class TimeOfDayDiagramDataFactory {
  constructor(private readonly timeLogs: TimeLog[]) {}

  createData(): TimeOfDayDiagramDto {
    // minutes[weekdayIndex][hour]
    const minutes = WEEKDAYS.map(() => new Array<number>(24).fill(0));

    for (const timeLog of this.timeLogs) {
      if (!timeLog.endTime) continue;
      const weekdayIndex = DateFns.getISODay(timeLog.startTime) - 1;
      let from = timeLog.startTime;
      while (from < timeLog.endTime) {
        // Not startOfHour + 1h: in the repeated hour at the end of daylight
        // saving time that can lie before `from` and never advance.
        const hourEnd = DateFns.addSeconds(
          from,
          3600 - from.getMinutes() * 60 - from.getSeconds()
        );
        const to = hourEnd < timeLog.endTime ? hourEnd : timeLog.endTime;
        minutes[weekdayIndex][from.getHours()] +=
          DateFns.differenceInSeconds(to, from) / 60;
        from = to;
      }
    }

    const usedHours = minutes.flatMap((row) =>
      row.flatMap((value, hour) => (value > 0 ? [hour] : []))
    );
    if (usedHours.length === 0) return { hours: [], cells: [] };

    const first = Math.min(...usedHours);
    const last = Math.max(...usedHours);
    const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    const max = Math.max(...minutes.flat());

    const cells = hours.flatMap((hour) =>
      WEEKDAYS.map((weekday, index) => ({
        weekday,
        weekdayShort: weekday.substring(0, 3).toUpperCase(),
        hour,
        minutes: minutes[index][hour],
        intensity: minutes[index][hour] / max,
      }))
    );

    return { hours, cells };
  }
}
