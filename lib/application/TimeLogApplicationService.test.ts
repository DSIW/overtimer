import { vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import OverlappingTimeLogError from "../domain/tracking/OverlappingTimeLogError";
import TimeLogApplicationService from "./TimeLogApplicationService";
import {
  endOfTimeRange,
  startOfTimeRange,
} from "../domain/tracking/time-ranges";

const { all, allBefore, update } = vi.hoisted(() => ({
  update: vi.fn(),
  all: vi.fn(),
  allBefore: vi.fn(),
}));

vi.mock("../infrastructure/TimeLogRepository", () => ({
  default: class {
    all = all;
    allBefore = allBefore;
    update = update;
  },
}));

describe("TimeLogApplicationService#getAllRecentTimeLogs()", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("queries a quarter from its start up to its end", async () => {
    await new TimeLogApplicationService().getAllRecentTimeLogs("q1");

    expect(allBefore).toHaveBeenCalledWith(
      startOfTimeRange("q1", new Date()),
      endOfTimeRange("q1", new Date())
    );
    expect(allBefore.mock.calls[0][1]).toBeInstanceOf(Date);
  });

  it("queries a week range from its start without an end", async () => {
    await new TimeLogApplicationService().getAllRecentTimeLogs("w12");

    expect(allBefore).toHaveBeenCalledWith(
      startOfTimeRange("w12", new Date()),
      undefined
    );
  });

  it("uses last 8 weeks when no time range is given", async () => {
    await new TimeLogApplicationService().getAllRecentTimeLogs();

    expect(allBefore).toHaveBeenCalledWith(
      startOfTimeRange("w8", new Date()),
      undefined
    );
  });
});

describe("TimeLogApplicationService#getTimerTimeLogs()", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T12:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("returns today's and every running time log, whatever the range", async () => {
    const today = new TimeLog({
      startTime: new Date("2026-10-28T08:00:00"),
      endTime: new Date("2026-10-28T10:00:00"),
    });
    const forgotten = new TimeLog({
      startTime: new Date("2026-01-05T08:00:00"),
    });
    const old = new TimeLog({
      startTime: new Date("2026-01-06T08:00:00"),
      endTime: new Date("2026-01-06T10:00:00"),
    });
    all.mockResolvedValue([today, old, forgotten]);

    const timeLogs = await new TimeLogApplicationService().getTimerTimeLogs();

    expect(timeLogs).toEqual([today, forgotten]);
  });
});

describe("TimeLogApplicationService#update()", () => {
  const log = (id: number, start: string, end: string) =>
    new TimeLog({
      id,
      startTime: new Date(`2026-10-28T${start}`),
      endTime: new Date(`2026-10-28T${end}`),
    });

  beforeEach(() => {
    all.mockResolvedValue([log(1, "08:00", "10:00"), log(2, "11:00", "12:00")]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("stores a change that overlaps no other time log", async () => {
    const changed = log(1, "08:00", "11:00");

    await new TimeLogApplicationService().update(changed);

    expect(update).toHaveBeenCalledWith(changed);
  });

  it("refuses a change that overlaps another time log", async () => {
    const changed = log(1, "08:00", "11:30");

    await expect(
      new TimeLogApplicationService().update(changed)
    ).rejects.toThrow(OverlappingTimeLogError);
    expect(update).not.toHaveBeenCalled();
  });
});
