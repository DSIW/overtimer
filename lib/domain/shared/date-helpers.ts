import * as DateFns from "date-fns";

/** Wall-clock time, also on daylight saving change days. */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function withTime(date: Date, formattedTime: string) {
  const [hours, minutes, seconds] = formattedTime.split(":");

  let dateWithNewTime = DateFns.parseISO(DateFns.formatISO(date));
  dateWithNewTime = DateFns.setHours(dateWithNewTime, +hours);
  dateWithNewTime = DateFns.setMinutes(dateWithNewTime, +minutes);
  dateWithNewTime = DateFns.setSeconds(dateWithNewTime, +seconds);
  dateWithNewTime = DateFns.setMilliseconds(dateWithNewTime, 0);
  return dateWithNewTime;
}
