import { isToday } from "date-fns";
import TimeLog from "../domain/tracking/TimeLog";
import { overlapsAny } from "../domain/tracking/overlap";
import OverlappingTimeLogError from "../domain/tracking/OverlappingTimeLogError";
import TimeLogRepository from "../infrastructure/TimeLogRepository";
import {
  endOfTimeRange,
  startOfTimeRange,
  DEFAULT_TIME_RANGE_OPTION_ID,
} from "../domain/tracking/time-ranges";

export default class TimeLogApplicationService {
  constructor(
    private readonly timeLogRepository: TimeLogRepository = new TimeLogRepository()
  ) {}

  async getAllCount() {
    return await this.timeLogRepository.count();
  }

  async getAllRecentTimeLogs(
    timeRangeOptionId: string = DEFAULT_TIME_RANGE_OPTION_ID
  ) {
    const recentLimitDate = startOfTimeRange(timeRangeOptionId, new Date());
    const endDate = endOfTimeRange(timeRangeOptionId, new Date());
    return await this.timeLogRepository.allBefore(recentLimitDate, endDate);
  }

  /**
   * The time logs the timer works on: today's and every running one, whatever
   * time range is selected for display.
   */
  async getTimerTimeLogs(): Promise<TimeLog[]> {
    const timeLogs = await this.timeLogRepository.all();
    return timeLogs.filter(
      (timeLog) => timeLog.isRunning() || isToday(timeLog.startTime)
    );
  }

  async getAllTimeLogs() {
    return await this.timeLogRepository.all();
  }

  /** Throws OverlappingTimeLogError rather than storing an overlap. */
  async update(timeLog: TimeLog) {
    if (overlapsAny(timeLog, await this.timeLogRepository.all())) {
      throw new OverlappingTimeLogError();
    }
    await this.timeLogRepository.update(timeLog);
  }

  async delete(timeLog: TimeLog) {
    await this.timeLogRepository.delete(timeLog);
  }
}

export const timeLogApplicationService = new TimeLogApplicationService();
