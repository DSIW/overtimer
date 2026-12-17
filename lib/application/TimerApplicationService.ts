import { endOfDay, isSameDay, isToday } from "date-fns";
import TimeLog from "../domain/tracking/TimeLog";
import { overlapsAny } from "../domain/tracking/overlap";
import TimeLogRepository from "../infrastructure/TimeLogRepository";
import { exportImportApplicationService } from "./ExportImportApplicationService";

export default class TimerApplicationService {
  constructor(
    private readonly timeLogRepository: TimeLogRepository = new TimeLogRepository()
  ) {}

  /**
   * Starts a timer unless a time log is already running or one already covers
   * the current time. Such logs may be hidden by the selected time range, so
   * the whole history is checked.
   * Returns whether a timer was started.
   */
  async start(): Promise<boolean> {
    if ((await this.timeLogRepository.running()).length > 0) {
      return false;
    }

    const timeLog = TimeLog.startedNow(new Date());
    if (overlapsAny(timeLog, await this.timeLogRepository.all())) {
      return false;
    }
    await this.timeLogRepository.save(timeLog);
    return true;
  }

  async stop(currentTimeLog: TimeLog) {
    const now = new Date();
    const ended = await this.finish(currentTimeLog, now);

    if (ended) {
      await exportImportApplicationService.exportAllTimeLogsAfterWorkdayEnd(
        now
      );
    }
  }

  /** Running time logs that started before today (forgotten timers). */
  async getOpenTimeLogsBeforeToday(): Promise<TimeLog[]> {
    const running = await this.timeLogRepository.running();
    return running.filter((timeLog) => !isToday(timeLog.startTime));
  }

  /** Ends every running time log from an earlier day at the end of its day. */
  async closeOpenTimeLogsBeforeToday(): Promise<void> {
    const now = new Date();
    for (const timeLog of await this.getOpenTimeLogsBeforeToday()) {
      await this.finish(timeLog, now);
    }
  }

  /** Returns false if the time log was empty and has been discarded. */
  private async finish(timeLog: TimeLog, now: Date): Promise<boolean> {
    // a log forgotten over midnight ends at the end of the day it started on
    const endTime = isSameDay(now, timeLog.startTime)
      ? now
      : endOfDay(timeLog.startTime);

    // a log that would be empty (stopped within the second it was started)
    // carries no information and would be invalid, so it is discarded
    if (timeLog.isEmptyAt(endTime)) {
      await this.timeLogRepository.delete(timeLog);
      return false;
    }

    await this.timeLogRepository.update(new TimeLog({ ...timeLog, endTime }));
    return true;
  }
}

export const timerApplicationService = new TimerApplicationService();
