import TimeLogRepository from "../infrastructure/TimeLogRepository";
import TimeLogsFile from "../infrastructure/TimeLogsFile";
import { format, isAfter } from "date-fns";
import { todayWorkdayEnd } from "../domain/accounting/accounting-settings";

export default class ExportImportApplicationService {
  constructor(
    private readonly timeLogRepository: TimeLogRepository = new TimeLogRepository()
  ) {}

  async importFile(file: File) {
    const timeLogs = await new TimeLogsFile().read(file);
    if (timeLogs.length > 0) {
      await this.timeLogRepository.replaceAll(timeLogs);
    }
  }

  async exportAllTimeLogs() {
    const timeLogs = await this.timeLogRepository.all();
    const fileName = `${format(new Date(), "yyyy-MM-dd_HH-mm")}_overtimer.json`;
    await new TimeLogsFile().write(fileName, timeLogs);
  }

  async exportAllTimeLogsAfterWorkdayEnd(date: Date) {
    const afterWorkday = isAfter(date, todayWorkdayEnd(new Date()));
    if (afterWorkday) {
      await this.exportAllTimeLogs();
    }
  }
}

export const exportImportApplicationService =
  new ExportImportApplicationService();
