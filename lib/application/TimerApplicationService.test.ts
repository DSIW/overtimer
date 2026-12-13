import { vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import TimerApplicationService from "./TimerApplicationService";

const { all, save, update, remove, running, exportAfterWorkdayEnd } =
  vi.hoisted(() => ({
    all: vi.fn(async (): Promise<unknown[]> => []),
    save: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    running: vi.fn(),
    exportAfterWorkdayEnd: vi.fn(),
  }));

vi.mock("../infrastructure/TimeLogRepository", () => ({
  default: class {
    all = all;
    save = save;
    update = update;
    delete = remove;
    running = running;
  },
}));
vi.mock("./ExportImportApplicationService", () => ({
  exportImportApplicationService: {
    exportAllTimeLogsAfterWorkdayEnd: exportAfterWorkdayEnd,
  },
}));

describe("TimerApplicationService#stop()", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T10:00:00.800"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("stops a running time log", async () => {
    const running = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-28T08:00:00"),
    });

    await new TimerApplicationService().stop(running);

    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0][0].endTime).toEqual(
      new Date("2026-10-28T10:00:00")
    );
    expect(remove).not.toHaveBeenCalled();
  });

  it("discards a time log stopped within the second it was started", async () => {
    const running = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-28T10:00:00.100"),
    });

    await new TimerApplicationService().stop(running);

    expect(remove).toHaveBeenCalledWith(running);
    expect(update).not.toHaveBeenCalled();
    expect(exportAfterWorkdayEnd).not.toHaveBeenCalled();
  });

  it("hands the stop moment to the automatic backup after storing the stop", async () => {
    const running = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-28T08:00:00"),
    });

    await new TimerApplicationService().stop(running);

    expect(exportAfterWorkdayEnd).toHaveBeenCalledWith(new Date());
    expect(update.mock.invocationCallOrder[0]).toBeLessThan(
      exportAfterWorkdayEnd.mock.invocationCallOrder[0]
    );
  });

  it("ends a time log forgotten over midnight at the end of its day", async () => {
    const running = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-27T08:00:00"),
    });

    await new TimerApplicationService().stop(running);

    expect(update.mock.calls[0][0].endTime).toEqual(
      new Date("2026-10-27T23:59:59")
    );
  });
});

describe("TimerApplicationService#start()", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T10:00:00.800"));
  });

  beforeEach(() => {
    running.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("creates a running time log started now", async () => {
    expect(await new TimerApplicationService().start()).toBe(true);

    expect(save).toHaveBeenCalledTimes(1);
    const created: TimeLog = save.mock.calls[0][0];
    expect(created.startTime).toEqual(new Date("2026-10-28T10:00:00"));
    expect(created.endTime).toBeUndefined();
    expect(created.isRunning()).toBe(true);
  });
});

describe("TimerApplicationService#start() with a running time log", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T10:00:00.800"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it.each([
    ["today", "2026-10-28T08:00:00"],
    ["an earlier day", "2026-10-20T08:00:00"],
  ])("does not start another timer while one runs from %s", async (_, at) => {
    running.mockResolvedValue([
      new TimeLog({ id: 1, startTime: new Date(at) }),
    ]);

    expect(await new TimerApplicationService().start()).toBe(false);

    expect(save).not.toHaveBeenCalled();
  });
});

describe("TimerApplicationService open time logs before today", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T10:00:00.800"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  const today = new TimeLog({
    id: 3,
    startTime: new Date("2026-10-28T08:00:00"),
  });
  const yesterday = new TimeLog({
    id: 2,
    startTime: new Date("2026-10-27T08:00:00"),
  });
  const lastWeek = new TimeLog({
    id: 1,
    startTime: new Date("2026-10-20T09:00:00"),
  });

  it("lists only running time logs from earlier days", async () => {
    running.mockResolvedValue([today, yesterday, lastWeek]);

    expect(
      await new TimerApplicationService().getOpenTimeLogsBeforeToday()
    ).toEqual([yesterday, lastWeek]);
  });

  it("ends each of them at the end of the day it started on", async () => {
    running.mockResolvedValue([today, yesterday, lastWeek]);

    await new TimerApplicationService().closeOpenTimeLogsBeforeToday();

    expect(update).toHaveBeenCalledTimes(2);
    expect(update.mock.calls.map(([log]) => log.endTime)).toEqual([
      new Date("2026-10-27T23:59:59"),
      new Date("2026-10-20T23:59:59"),
    ]);
    expect(exportAfterWorkdayEnd).not.toHaveBeenCalled();
  });
});

describe("TimerApplicationService#stop() after midnight", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T00:30:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("ends a log forgotten over midnight on the day it started", async () => {
    const running = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-27T23:00:00"),
    });

    await new TimerApplicationService().stop(running);

    const stopped: TimeLog = update.mock.calls[0][0];
    expect(stopped.isDone()).toBe(true);
    expect(stopped.startTime < stopped.endTime!).toBe(true);
    expect(stopped.endTime!.toDateString()).toEqual(
      stopped.startTime.toDateString()
    );
  });

  it("discards a log started in the last second of the previous day", async () => {
    const running = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-27T23:59:59.500"),
    });

    await new TimerApplicationService().stop(running);

    expect(remove).toHaveBeenCalledWith(running);
    expect(update).not.toHaveBeenCalled();
  });
});

describe("TimerApplicationService#start() with a time log ahead", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T10:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("refuses to start a timer that would overlap it", async () => {
    running.mockResolvedValue([]);
    all.mockResolvedValueOnce([
      new TimeLog({
        id: 1,
        startTime: new Date("2026-10-28T09:00:00"),
        endTime: new Date("2026-10-28T11:00:00"),
      }),
    ]);

    expect(await new TimerApplicationService().start()).toBe(false);
    expect(save).not.toHaveBeenCalled();
  });
});
