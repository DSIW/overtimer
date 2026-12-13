import "fake-indexeddb/auto";
import Dexie from "dexie";
import IndexDb from "./IndexDb";

const NAME = "OvertimerDatabase";

/** A database as the first release created it. */
async function createVersion1(records: object[]) {
  const db = new Dexie(NAME);
  db.version(1).stores({ timeLogs: "&startTime,endTime" });
  await db.table("timeLogs").bulkAdd(records);
  db.close();
}

describe("IndexDb upgrade from version 1", () => {
  const records = [
    {
      startTime: new Date("2020-01-01T08:00:00"),
      endTime: new Date("2020-01-01T12:00:00"),
    },
    { startTime: new Date("2020-01-02T08:00:00") },
  ];

  afterEach(() => Dexie.delete(NAME));

  it("keeps every time log and gives each an id", async () => {
    await createVersion1(records);
    const db = new IndexDb();

    const timeLogs = await db.timeLogs.orderBy("startTime").toArray();
    db.close();

    expect(timeLogs).toEqual(
      records.map((record) => ({ ...record, id: expect.any(Number) }))
    );
    expect(timeLogs[0].id).not.toBe(timeLogs[1].id);
  });

  it("leaves only the time log table behind", async () => {
    await createVersion1(records);
    const db = new IndexDb();
    await db.open();

    const tables = Array.from(db.backendDB().objectStoreNames);
    db.close();

    expect(tables).toEqual(["timeLogs"]);
  });
});
