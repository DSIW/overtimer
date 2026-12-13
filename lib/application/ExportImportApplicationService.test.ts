import { vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import ExportImportApplicationService from "./ExportImportApplicationService";

const { all, replaceAll, saveAs } = vi.hoisted(() => ({
  all: vi.fn(),
  replaceAll: vi.fn(),
  saveAs: vi.fn(),
}));

vi.mock("../infrastructure/TimeLogRepository", () => ({
  default: class {
    all = all;
    replaceAll = replaceAll;
  },
}));
vi.mock("file-saver", () => ({ saveAs }));

function running(start: string): TimeLog {
  return new TimeLog({ id: 1, startTime: new Date(start) });
}

function done(start: string, end: string): TimeLog {
  return new TimeLog({
    id: 2,
    startTime: new Date(start),
    endTime: new Date(end),
  });
}

async function exportedEntries(): Promise<
  { startTime: string; endTime?: string }[]
> {
  const blob: Blob = saveAs.mock.calls[0][0];
  return JSON.parse(await blob.text());
}

function exportedFileName(): string {
  return saveAs.mock.calls[0][1];
}

const fileOf = (records: object[]) =>
  new File([JSON.stringify(records)], "backup.json");

describe("ExportImportApplicationService", () => {
  // now: Wed, 2026-10-28 18:30
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T18:30:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe("#exportAllTimeLogs() (ExportTimeLogs)", () => {
    it("exports every stored time log, including old and running ones", async () => {
      all.mockResolvedValue([
        running("2026-10-28T18:00:00"),
        done("2026-10-28T08:00:00", "2026-10-28T12:00:00"),
        done("2020-01-06T08:00:00", "2020-01-06T16:00:00"),
      ]);

      await new ExportImportApplicationService().exportAllTimeLogs();

      const entries = await exportedEntries();
      expect(entries).toHaveLength(3);
      expect(entries.map((e) => +new Date(e.startTime))).toEqual([
        +new Date("2026-10-28T18:00:00"),
        +new Date("2026-10-28T08:00:00"),
        +new Date("2020-01-06T08:00:00"),
      ]);
    });

    it("writes the start and, for done time logs only, the end of each entry", async () => {
      all.mockResolvedValue([
        running("2026-10-28T18:00:00"),
        done("2026-10-28T08:00:00", "2026-10-28T12:00:00"),
      ]);

      await new ExportImportApplicationService().exportAllTimeLogs();

      const [runningEntry, doneEntry] = await exportedEntries();
      expect(runningEntry.endTime).toBeUndefined();
      expect(+new Date(doneEntry.endTime!)).toEqual(
        +new Date("2026-10-28T12:00:00")
      );
    });

    it("names the file after the export date and time", async () => {
      all.mockResolvedValue([]);

      await new ExportImportApplicationService().exportAllTimeLogs();

      expect(exportedFileName()).toEqual("2026-10-28_18-30_overtimer.json");
    });
  });

  describe("#exportAllTimeLogsAfterWorkdayEnd() (AutomaticBackupAfterWorkdayEnd)", () => {
    it("backs up every stored time log when stopped after the workday end", async () => {
      vi.setSystemTime(new Date("2026-10-28T17:00:01"));
      all.mockResolvedValue([
        done("2026-10-28T08:00:00", "2026-10-28T17:00:01"),
        done("2026-10-27T08:00:00", "2026-10-27T16:00:00"),
      ]);

      await new ExportImportApplicationService().exportAllTimeLogsAfterWorkdayEnd(
        new Date()
      );

      expect(saveAs).toHaveBeenCalledTimes(1);
      expect(await exportedEntries()).toHaveLength(2);
    });

    it("makes no backup when stopped exactly at the workday end", async () => {
      vi.setSystemTime(new Date("2026-10-28T17:00:00"));
      all.mockResolvedValue([
        done("2026-10-28T08:00:00", "2026-10-28T17:00:00"),
      ]);

      await new ExportImportApplicationService().exportAllTimeLogsAfterWorkdayEnd(
        new Date()
      );

      expect(saveAs).not.toHaveBeenCalled();
    });

    it("makes no backup when stopped before the workday end", async () => {
      vi.setSystemTime(new Date("2026-10-28T12:00:00"));
      all.mockResolvedValue([
        done("2026-10-28T08:00:00", "2026-10-28T12:00:00"),
      ]);

      await new ExportImportApplicationService().exportAllTimeLogsAfterWorkdayEnd(
        new Date()
      );

      expect(saveAs).not.toHaveBeenCalled();
    });
  });

  describe("#importFile() (ImportTimeLogs)", () => {
    it("replaces the stored time logs with the file's entries", async () => {
      await new ExportImportApplicationService().importFile(
        fileOf([
          {
            startTime: "2026-10-27T08:00:00",
            endTime: "2026-10-27T16:00:00",
          },
          { startTime: "2026-10-28T08:00:00" },
        ])
      );

      expect(replaceAll).toHaveBeenCalledTimes(1);
      const imported: TimeLog[] = replaceAll.mock.calls[0][0];
      expect(imported.map((log) => log.startTime)).toEqual([
        new Date("2026-10-27T08:00:00"),
        new Date("2026-10-28T08:00:00"),
      ]);
      expect(imported[0].isDone()).toBe(true);
      expect(imported[0].endTime).toEqual(new Date("2026-10-27T16:00:00"));
      expect(imported[1].isRunning()).toBe(true);
    });

    it("changes nothing if one entry of the file is invalid", async () => {
      const result = new ExportImportApplicationService().importFile(
        fileOf([
          {
            startTime: "2026-10-27T08:00:00",
            endTime: "2026-10-27T16:00:00",
          },
          {
            startTime: "2026-10-26T16:00:00",
            endTime: "2026-10-26T08:00:00",
          },
        ])
      );

      await expect(result).rejects.toThrow();
      expect(replaceAll).not.toHaveBeenCalled();
    });

    it("changes nothing if two entries start at the same time", async () => {
      const result = new ExportImportApplicationService().importFile(
        fileOf([
          {
            startTime: "2026-10-27T08:00:00",
            endTime: "2026-10-27T16:00:00",
          },
          {
            startTime: "2026-10-27T08:00:00",
            endTime: "2026-10-27T10:00:00",
          },
        ])
      );

      await expect(result).rejects.toThrow();
      expect(replaceAll).not.toHaveBeenCalled();
    });
  });
});
