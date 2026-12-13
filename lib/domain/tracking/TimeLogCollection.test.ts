import TimeLog from "./TimeLog";
import TimeLogCollection from "./TimeLogCollection";

describe("TimeLogCollection.sorted()", () => {
  it("sorts by start time without reordering the given array", () => {
    const later = new TimeLog({ startTime: new Date(2026, 0, 1, 12) });
    const earlier = new TimeLog({ startTime: new Date(2026, 0, 1, 8) });
    const timeLogs = [later, earlier];

    const sorted = new TimeLogCollection(timeLogs).sorted();

    expect(sorted).toEqual([earlier, later]);
    expect(timeLogs).toEqual([later, earlier]);
  });
});
