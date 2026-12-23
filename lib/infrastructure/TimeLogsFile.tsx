import { saveAs } from "file-saver";
import { formatISO, parseISO } from "date-fns";
import TimeLog from "../domain/tracking/TimeLog";
import { overlapsAny } from "../domain/tracking/overlap";
import InvalidTimeLogFileError from "../domain/backup/InvalidTimeLogFileError";

interface TimeLogRecord {
  startTime: string;
  endTime: string | undefined;
}

export default class TimeLogsFile {
  async write(fileName: string, timeLogs: TimeLog[]) {
    const timeLogRecords = timeLogs.map((timeLog) => ({
      startTime: formatISO(timeLog.startTime),
      endTime: timeLog.endTime && formatISO(timeLog.endTime),
    }));
    const timeLogJson = JSON.stringify(timeLogRecords, null, 2);

    const blob = new Blob([timeLogJson], {
      type: "application/json;charset=utf-8",
    });
    saveAs(blob, fileName);
  }

  /** Throws InvalidTimeLogFileError if any part of the file is invalid. */
  async read(file: File): Promise<TimeLog[]> {
    const records = parseRecords(await file.text());
    const timeLogs = records.map(toTimeLog);
    assertUniqueStartTimes(timeLogs);
    assertOneRunning(timeLogs);
    assertNoOverlaps(timeLogs);
    return timeLogs;
  }
}

function parseRecords(content: string): TimeLogRecord[] {
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch {
    throw new InvalidTimeLogFileError("The file is not valid JSON.");
  }

  if (!Array.isArray(json)) {
    throw new InvalidTimeLogFileError(
      "The file does not contain a list of time logs."
    );
  }
  return json;
}

function toTimeLog(record: TimeLogRecord, index: number): TimeLog {
  const invalid = new InvalidTimeLogFileError(`Entry ${index + 1} is invalid.`);
  if (!isTimeLogRecord(record)) {
    throw invalid;
  }

  const timeLog = new TimeLog({
    startTime: parseISO(record.startTime),
    endTime:
      record.endTime !== undefined ? parseISO(record.endTime) : undefined,
  });
  if (!timeLog.isImportable(new Date())) {
    throw invalid;
  }
  return timeLog;
}

function isTimeLogRecord(record: TimeLogRecord): boolean {
  const isOptionalText = (value: unknown) =>
    value === undefined || typeof value === "string";
  return (
    typeof record?.startTime === "string" && isOptionalText(record.endTime)
  );
}

function assertUniqueStartTimes(timeLogs: TimeLog[]) {
  const startTimes = new Set<number>();
  timeLogs.forEach((timeLog, index) => {
    const startTime = timeLog.startTime.getTime();
    if (startTimes.has(startTime)) {
      throw new InvalidTimeLogFileError(
        `The start time of entry ${index + 1} appears more than once.`
      );
    }
    startTimes.add(startTime);
  });
}

function assertOneRunning(timeLogs: TimeLog[]) {
  if (timeLogs.filter((timeLog) => timeLog.isRunning()).length > 1) {
    throw new InvalidTimeLogFileError("More than one entry is running.");
  }
}

function assertNoOverlaps(timeLogs: TimeLog[]) {
  timeLogs.forEach((timeLog, index) => {
    if (overlapsAny(timeLog, timeLogs.slice(0, index))) {
      throw new InvalidTimeLogFileError(
        `Entry ${index + 1} overlaps another entry.`
      );
    }
  });
}
