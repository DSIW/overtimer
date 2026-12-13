import { timerState } from "./timer-state";
import * as DateFns from "date-fns";
import { HOUR } from "../shared/time-units";
import { withTime } from "../shared/date-helpers";
import TimeLogTestFactory from "../tracking/TimeLogTestFactory";

// test week: Mon, 2022-08-01 .. Sun, 2022-08-07
const TODAY = DateFns.parseISO("2022-08-01");

describe("timerState()", () => {
  describe("timerState()", () => {
    it("returns remaining 8h when timer has not been started", () => {
      const state = timerState([], TODAY);

      expect(state).toEqual({
        isRunning: false,
        value: 8 * HOUR,
        percentage: 100,
        isOverdue: false,
      });
    });

    it("returns remaining 4h if timer runs for 4 hours", () => {
      const today = withTime(new Date(), "17:00:00");
      const timeLog = TimeLogTestFactory.testRunningTimeLog(
        DateFns.subHours(today, 4)
      );
      const state = timerState([timeLog], today);

      expect(state).toEqual({
        isRunning: true,
        value: 4 * HOUR,
        percentage: 50,
        isOverdue: false,
        endForecast: DateFns.addHours(today, 4),
      });
    });

    it("forecasts no end time when the timer is stopped", () => {
      const state = timerState([], TODAY);

      expect(state.endForecast).toBeUndefined();
    });

    it("forecasts no end time once the target is reached", () => {
      const today = withTime(new Date(), "17:00:00");
      const timeLog = TimeLogTestFactory.testRunningTimeLog(
        DateFns.subHours(today, 9)
      );
      const state = timerState([timeLog], today);

      expect(state.endForecast).toBeUndefined();
    });

    it("returns overtime of 1h if timer runs for 9 hours", () => {
      const today = withTime(new Date(), "17:00:00");
      const timeLog = TimeLogTestFactory.testRunningTimeLog(
        DateFns.subHours(today, 9)
      );
      const state = timerState([timeLog], today);

      expect(state).toEqual({
        isRunning: true,
        value: 1 * HOUR,
        percentage: 100,
        isOverdue: true,
      });
    });
  });

  describe("timerState() with a running time log from a previous day", () => {
    it("does not count the previous day's elapsed time for today", () => {
      const now = withTime(new Date(), "17:00:00");
      const timeLog = TimeLogTestFactory.testRunningTimeLog(
        DateFns.subDays(DateFns.subHours(now, 4), 1)
      );
      const state = timerState([timeLog], now);

      expect(state).toMatchObject({
        value: 8 * HOUR,
        isOverdue: false,
      });
    });
  });

  it("forecasts no end time for a running time log from a previous day", () => {
    const forgotten = TimeLogTestFactory.testRunningTimeLog(
      new Date("2026-10-27T08:00:00")
    );

    const values = timerState([forgotten], new Date("2026-10-28T09:00:00"));

    expect(values.isRunning).toBe(true);
    expect(values.endForecast).toBeUndefined();
  });

  describe("pauseMs in timerState()", () => {
    const at = (time: string) => withTime(TODAY, time);
    const doneLog = (start: string, hours: number) =>
      TimeLogTestFactory.testFulfilledTimeLog(TODAY, start, hours);

    it("returns time since last stop within the pause window", () => {
      const state = timerState([doneLog("08:00:00", 2)], at("10:30:00"));

      expect(state.pauseMs).toBe(30 * 60 * 1000);
    });

    it("uses the latest stop of today", () => {
      const state = timerState(
        [doneLog("11:00:00", 1), doneLog("08:00:00", 2)],
        at("12:30:00")
      );

      expect(state.pauseMs).toBe(30 * 60 * 1000);
    });

    it("is undefined if no time log is finished today", () => {
      const state = timerState([], at("10:00:00"));

      expect(state.pauseMs).toBeUndefined();
    });

    it("is undefined while timer is running", () => {
      const running = TimeLogTestFactory.testRunningTimeLog(at("10:00:00"));
      const state = timerState(
        [running, doneLog("08:00:00", 1)],
        at("10:30:00")
      );

      expect(state.pauseMs).toBeUndefined();
    });

    it("is undefined if 8h are worked", () => {
      const state = timerState([doneLog("08:00:00", 8)], at("16:30:00"));

      expect(state.pauseMs).toBeUndefined();
    });

    it("is undefined before 06:00", () => {
      const state = timerState([doneLog("04:00:00", 1)], at("05:30:00"));

      expect(state.pauseMs).toBeUndefined();
    });

    it("is undefined from 17:00", () => {
      const state = timerState([doneLog("08:00:00", 2)], at("17:00:00"));

      expect(state.pauseMs).toBeUndefined();
    });
  });
});

describe("timerState() for today's worked time", () => {
  // Wed, 2026-10-28
  const at = (time: string) => withTime(DateFns.parseISO("2026-10-28"), time);
  const doneLog = (day: string, start: string, hours: number) =>
    TimeLogTestFactory.testFulfilledTimeLog(
      DateFns.parseISO(day),
      start,
      hours
    );

  it("adds the running time log's elapsed time to today's done time logs", () => {
    // 3h done + 2h running => 3h remaining
    const timeLogs = [
      TimeLogTestFactory.testRunningTimeLog(at("12:00:00")),
      doneLog("2026-10-28", "08:00:00", 3),
    ];

    const values = timerState(timeLogs, at("14:00:00"));

    expect(values).toMatchObject({
      isRunning: true,
      value: 3 * HOUR,
      isOverdue: false,
    });
  });

  it("does not count previous days' time logs for today", () => {
    const timeLogs = [doneLog("2026-10-27", "08:00:00", 6)];

    const values = timerState(timeLogs, at("14:00:00"));

    expect(values).toMatchObject({ value: 8 * HOUR, isOverdue: false });
  });

  it("is overdue as soon as exactly the daily target is worked", () => {
    const timeLogs = [doneLog("2026-10-28", "06:00:00", 8)];

    const values = timerState(timeLogs, at("14:30:00"));

    expect(values).toMatchObject({ value: 0, isOverdue: true });
  });

  it("shows a pause from the start of the pause window", () => {
    const timeLogs = [doneLog("2026-10-28", "05:00:00", 0.5)];

    const values = timerState(timeLogs, at("06:00:00"));

    expect(values.pauseMs).toBe(30 * 60 * 1000);
  });

  it("shows no pause for a stop on a previous day", () => {
    const timeLogs = [doneLog("2026-10-27", "08:00:00", 2)];

    const values = timerState(timeLogs, at("10:00:00"));

    expect(values.pauseMs).toBeUndefined();
  });
});
