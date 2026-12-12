import { hourTicks } from "./hourTicks";

describe("hourTicks()", () => {
  it("returns evenly spaced whole hours with room around the data", () => {
    // 08:12 to 17:40
    expect(hourTicks([[492, 1060]])).toEqual(
      [7, 10, 13, 16, 19].map((hour) => hour * 60)
    );
  });

  it("uses one hour steps for a short range", () => {
    expect(hourTicks([[540, 660]])).toEqual(
      [8, 9, 10, 11, 12].map((hour) => hour * 60)
    );
  });

  it("stays within the day", () => {
    const ticks = hourTicks([[10, 1430]]);

    expect(ticks[0]).toBe(0);
    expect(ticks[ticks.length - 1]).toBe(1440);
  });

  it("returns no ticks without data", () => {
    expect(hourTicks([])).toEqual([]);
  });
});
