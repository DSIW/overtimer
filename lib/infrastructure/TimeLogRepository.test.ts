import { vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import TimeLogRepository from "./TimeLogRepository";
import { isPersisted, requestPersistence } from "./PersistencePermission";

const { records, failBulkAdd } = vi.hoisted(() => ({
  records: [] as { id: number; startTime: Date; endTime?: Date }[],
  failBulkAdd: { value: false },
}));

// In-memory stand-in for the Dexie table, supporting the query chain the
// repository uses: orderBy("startTime").filter(fn).reverse().toArray().
vi.mock("./IndexDb", () => ({
  default: class {
    timeLogs = {
      mapToClass: () => undefined,
      count: async () => records.length,
      orderBy: () => {
        const ordered = [...records].sort(
          (a, b) => +a.startTime - +b.startTime
        );
        const chain = (rows: typeof records) => ({
          filter: (fn: (row: (typeof records)[number]) => boolean) =>
            chain(rows.filter(fn)),
          reverse: () => chain([...rows].reverse()),
          toArray: async () => rows,
        });
        return chain(ordered);
      },
      put: async (row: (typeof records)[number], id?: number) => {
        const key = id ?? row.id ?? records.length + 1;
        const index = records.findIndex((record) => record.id === key);
        const stored = { ...row, id: key };
        if (index >= 0) records[index] = stored;
        else records.push(stored);
      },
      delete: async (id: number) => {
        const index = records.findIndex((record) => record.id === id);
        if (index >= 0) records.splice(index, 1);
      },
      clear: async () => {
        records.length = 0;
      },
      bulkAdd: async (rows: (typeof records)[number][]) => {
        if (failBulkAdd.value) throw new Error("bulkAdd failed");
        rows.forEach((row, index) =>
          records.push({ ...row, id: row.id ?? index + 1 })
        );
      },
    };
    // all-or-nothing like a Dexie transaction: roll back on failure
    transaction = async (
      _mode: string,
      _table: unknown,
      scope: () => Promise<void>
    ) => {
      const snapshot = records.map((record) => ({ ...record }));
      try {
        await scope();
      } catch (error) {
        records.length = 0;
        records.push(...snapshot);
        throw error;
      }
    };
  },
}));
vi.mock("./PersistencePermission", () => ({
  isPersisted: vi.fn(),
  requestPersistence: vi.fn(),
}));

function store(...startTimes: string[]) {
  records.length = 0;
  startTimes.forEach((startTime, index) =>
    records.push({ id: index + 1, startTime: new Date(startTime) })
  );
}

const startsOf = (timeLogs: { startTime: Date }[]) =>
  timeLogs.map((timeLog) => timeLog.startTime.toISOString());

describe("TimeLogRepository#allBefore (time logs shown for a time range)", () => {
  const rangeStart = new Date("2026-07-01T00:00:00Z");
  const rangeEnd = new Date("2026-09-30T23:59:59.999Z");

  it("excludes a time log starting exactly at the range start", async () => {
    store("2026-07-01T00:00:00Z", "2026-07-01T08:00:00Z");

    const shown = await new TimeLogRepository().allBefore(rangeStart);

    expect(startsOf(shown)).toEqual(["2026-07-01T08:00:00.000Z"]);
  });

  it("includes a time log starting exactly at the range end", async () => {
    store("2026-09-30T23:59:59.999Z");

    const shown = await new TimeLogRepository().allBefore(rangeStart, rangeEnd);

    expect(shown).toHaveLength(1);
  });

  it("excludes time logs starting after the end of a bounded range", async () => {
    store(
      "2026-06-30T08:00:00Z",
      "2026-08-15T08:00:00Z",
      "2026-10-01T08:00:00Z"
    );

    const shown = await new TimeLogRepository().allBefore(rangeStart, rangeEnd);

    expect(startsOf(shown)).toEqual(["2026-08-15T08:00:00.000Z"]);
  });

  it("keeps every later time log when the range has no end", async () => {
    store("2026-08-15T08:00:00Z", "2027-01-05T08:00:00Z");

    const shown = await new TimeLogRepository().allBefore(rangeStart);

    expect(shown).toHaveLength(2);
  });

  it("returns the shown time logs newest first", async () => {
    store(
      "2026-07-02T08:00:00Z",
      "2026-07-04T08:00:00Z",
      "2026-07-03T08:00:00Z"
    );

    const shown = await new TimeLogRepository().allBefore(rangeStart);

    expect(startsOf(shown)).toEqual([
      "2026-07-04T08:00:00.000Z",
      "2026-07-03T08:00:00.000Z",
      "2026-07-02T08:00:00.000Z",
    ]);
  });

  it("does not delete hidden time logs: count still includes them", async () => {
    store("2026-06-30T08:00:00Z", "2026-08-15T08:00:00Z");
    const repository = new TimeLogRepository();

    const shown = await repository.allBefore(rangeStart, rangeEnd);

    expect(shown).toHaveLength(1);
    expect(await repository.count()).toBe(2);
  });
});

describe("TimeLogRepository#running", () => {
  it("returns only time logs without end time, newest first", async () => {
    store("2026-07-01T08:00:00Z", "2026-07-03T08:00:00Z");
    records.push({
      id: 3,
      startTime: new Date("2026-07-02T08:00:00Z"),
      endTime: new Date("2026-07-02T16:00:00Z"),
    });

    const running = await new TimeLogRepository().running();

    expect(startsOf(running)).toEqual([
      "2026-07-03T08:00:00.000Z",
      "2026-07-01T08:00:00.000Z",
    ]);
  });
});

describe("TimeLogRepository#replaceAll (importing a backup)", () => {
  afterEach(() => {
    failBulkAdd.value = false;
    vi.clearAllMocks();
  });

  it("removes every stored time log and stores the imported ones", async () => {
    store("2026-10-01T08:00:00Z", "2026-10-02T08:00:00Z");

    await new TimeLogRepository().replaceAll([
      new TimeLog({
        startTime: new Date("2026-10-27T08:00:00Z"),
        endTime: new Date("2026-10-27T16:00:00Z"),
      }),
    ]);

    expect(startsOf(records)).toEqual(["2026-10-27T08:00:00.000Z"]);
  });

  it("keeps the stored time logs if storing the imported ones fails", async () => {
    store("2026-10-01T08:00:00Z", "2026-10-02T08:00:00Z");
    failBulkAdd.value = true;

    await expect(
      new TimeLogRepository().replaceAll([
        new TimeLog({ startTime: new Date("2026-10-27T08:00:00Z") }),
      ])
    ).rejects.toThrow();

    expect(startsOf(records)).toEqual([
      "2026-10-01T08:00:00.000Z",
      "2026-10-02T08:00:00.000Z",
    ]);
  });
});

describe("TimeLogRepository storage persistence requests", () => {
  const doneLog = () =>
    new TimeLog({
      id: 1,
      startTime: new Date("2026-10-27T08:00:00Z"),
      endTime: new Date("2026-10-27T16:00:00Z"),
    });

  const saves: [string, (repository: TimeLogRepository) => Promise<void>][] = [
    [
      "creating a time log",
      (repository) =>
        repository.save(
          new TimeLog({ startTime: new Date("2026-10-28T08:00:00Z") })
        ),
    ],
    [
      "stopping or editing a time log",
      (repository) => repository.update(doneLog()),
    ],
    ["importing time logs", (repository) => repository.replaceAll([doneLog()])],
  ];

  beforeEach(() => {
    store("2026-10-27T08:00:00Z");
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it.each(saves)(
    "asks for persistent storage when %s while storage is not persistent",
    async (_name, act) => {
      vi.mocked(isPersisted).mockResolvedValue(false);

      await act(new TimeLogRepository());

      expect(requestPersistence).toHaveBeenCalledTimes(1);
    }
  );

  // Spec: the request is made on every save, even if storage is already
  // persistent (the browser ignores redundant requests).
  it.each(saves)(
    "asks for persistent storage when %s even if storage is already persistent",
    async (_name, act) => {
      vi.mocked(isPersisted).mockResolvedValue(true);

      await act(new TimeLogRepository());

      expect(requestPersistence).toHaveBeenCalledTimes(1);
    }
  );

  it("does not ask for persistent storage when deleting a time log", async () => {
    vi.mocked(isPersisted).mockResolvedValue(false);

    await new TimeLogRepository().delete(doneLog());

    expect(requestPersistence).not.toHaveBeenCalled();
  });
});
