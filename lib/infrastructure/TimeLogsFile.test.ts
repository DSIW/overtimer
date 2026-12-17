import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import TimeLogsFile from "./TimeLogsFile";

const { saveAs } = vi.hoisted(() => ({ saveAs: vi.fn() }));

vi.mock("file-saver", () => ({ saveAs }));

const fileOf = (records: object[]) =>
  new File([JSON.stringify(records)], "backup.json");

describe("TimeLogsFile#read", () => {
  it("reads valid time logs", async () => {
    const timeLogs = await new TimeLogsFile().read(
      fileOf([
        {
          startTime: "2020-01-01T08:00:00+00:00",
          endTime: "2020-01-01T12:00:00+00:00",
        },
        {
          startTime: "2020-01-01T13:00:00+00:00",
          endTime: "2020-01-01T17:00:00+00:00",
        },
      ])
    );

    expect(timeLogs).toHaveLength(2);
  });

  it("rejects the whole file if two time logs start at the same time", async () => {
    const read = new TimeLogsFile().read(
      fileOf([
        {
          startTime: "2020-01-01T08:00:00+00:00",
          endTime: "2020-01-01T12:00:00+00:00",
        },
        {
          startTime: "2020-01-01T08:00:00+00:00",
          endTime: "2020-01-01T10:00:00+00:00",
        },
      ])
    );

    await expect(read).rejects.toThrow("more than once");
  });
});

describe("TimeLogsFile#read entry validity", () => {
  // now: Wed, 2026-10-28 12:00
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T12:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const validEntry = {
    startTime: "2026-10-27T08:00:00",
    endTime: "2026-10-27T16:00:00",
  };

  it("rejects an entry ending before it starts", async () => {
    const read = new TimeLogsFile().read(
      fileOf([
        { startTime: "2026-10-26T16:00:00", endTime: "2026-10-26T08:00:00" },
      ])
    );

    await expect(read).rejects.toThrow("invalid");
  });

  it("rejects an entry ending exactly when it starts", async () => {
    const read = new TimeLogsFile().read(
      fileOf([
        { startTime: "2026-10-26T08:00:00", endTime: "2026-10-26T08:00:00" },
      ])
    );

    await expect(read).rejects.toThrow("invalid");
  });

  it("rejects an entry spanning two calendar days", async () => {
    const read = new TimeLogsFile().read(
      fileOf([
        { startTime: "2026-10-26T22:00:00", endTime: "2026-10-27T02:00:00" },
      ])
    );

    await expect(read).rejects.toThrow("invalid");
  });

  it("accepts a running entry that started earlier today", async () => {
    const timeLogs = await new TimeLogsFile().read(
      fileOf([{ startTime: "2026-10-28T08:00:00" }])
    );

    expect(timeLogs).toHaveLength(1);
    expect(timeLogs[0].isRunning()).toBe(true);
  });

  it("accepts a timer left running from an earlier day", async () => {
    const timeLogs = await new TimeLogsFile().read(
      fileOf([validEntry, { startTime: "2026-10-27T17:00:00" }])
    );

    expect(timeLogs).toHaveLength(2);
    expect(timeLogs[1].isRunning()).toBe(true);
  });

  it("rejects a running entry that starts in the future", async () => {
    const read = new TimeLogsFile().read(
      fileOf([{ startTime: "2026-10-28T13:00:00" }])
    );

    await expect(read).rejects.toThrow("invalid");
  });

  it("rejects the whole file if only one of its entries is invalid", async () => {
    const read = new TimeLogsFile().read(
      fileOf([
        validEntry,
        { startTime: "2026-10-26T16:00:00", endTime: "2026-10-26T08:00:00" },
      ])
    );

    await expect(read).rejects.toThrow("invalid");
  });
});

describe("TimeLogsFile#read overlaps", () => {
  it.each([
    [
      "two entries share time",
      [
        { startTime: "2020-01-01T09:00:00", endTime: "2020-01-01T17:00:00" },
        { startTime: "2020-01-01T10:00:00", endTime: "2020-01-01T18:00:00" },
      ],
      "Entry 2 overlaps another entry.",
    ],
    [
      "two entries are running",
      [
        { startTime: "2020-01-01T09:00:00" },
        { startTime: "2020-01-02T09:00:00" },
      ],
      "More than one entry is running.",
    ],
  ])("rejects a file in which %s", async (_, records, message) => {
    const read = new TimeLogsFile().read(fileOf(records));

    await expect(read).rejects.toThrow(message);
  });
});

describe("TimeLogsFile#write", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("writes one entry per time log with its start and, if done, its end", async () => {
    await new TimeLogsFile().write("backup.json", [
      new TimeLog({
        startTime: new Date("2026-10-27T08:00:00"),
        endTime: new Date("2026-10-27T16:00:00"),
      }),
      new TimeLog({ startTime: new Date("2026-10-28T08:00:00") }),
    ]);

    expect(saveAs.mock.calls[0][1]).toEqual("backup.json");
    const blob: Blob = saveAs.mock.calls[0][0];
    const entries = JSON.parse(await blob.text());
    expect(entries).toHaveLength(2);
    expect(+new Date(entries[0].startTime)).toEqual(
      +new Date("2026-10-27T08:00:00")
    );
    expect(+new Date(entries[0].endTime)).toEqual(
      +new Date("2026-10-27T16:00:00")
    );
    expect(+new Date(entries[1].startTime)).toEqual(
      +new Date("2026-10-28T08:00:00")
    );
    expect(entries[1].endTime).toBeUndefined();
  });

  it("round-trips through read", async () => {
    const written = [
      new TimeLog({
        startTime: new Date("2026-10-27T08:00:00"),
        endTime: new Date("2026-10-27T16:00:00"),
      }),
    ];
    await new TimeLogsFile().write("backup.json", written);
    const blob: Blob = saveAs.mock.calls[0][0];

    const read = await new TimeLogsFile().read(
      new File([await blob.text()], "backup.json")
    );

    expect(read.map((t) => [t.startTime, t.endTime])).toEqual([
      [written[0].startTime, written[0].endTime],
    ]);
  });
});

describe("TimeLogsFile#read rejected files", () => {
  it.each([
    ["no JSON", "not json", "The file is not valid JSON."],
    ["no list", "{}", "The file does not contain a list of time logs."],
    ["an empty entry", "[null]", "Entry 1 is invalid."],
  ])("says why a file with %s is rejected", async (_, content, message) => {
    const read = new TimeLogsFile().read(new File([content], "backup.json"));

    await expect(read).rejects.toThrow(
      expect.objectContaining({ name: "InvalidTimeLogFileError", message })
    );
  });
});
