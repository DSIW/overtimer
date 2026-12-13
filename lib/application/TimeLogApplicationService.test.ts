import { vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import TimeLogApplicationService from "./TimeLogApplicationService";
import {
  endOfTimeRange,
  startOfTimeRange,
} from "../domain/tracking/time-ranges";

const { all, allBefore } = vi.hoisted(() => ({
  all: vi.fn(),
  allBefore: vi.fn(),
}));

vi.mock("../infrastructure/TimeLogRepository", () => ({
  default: class {
    all = all;
    allBefore = allBefore;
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
