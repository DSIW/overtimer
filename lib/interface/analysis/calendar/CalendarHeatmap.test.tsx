import { render, screen } from "@testing-library/react";
import CalendarHeatmap from "./CalendarHeatmap";
import CalendarHeatmapDataFactory from "../../../domain/insights/CalendarHeatmapDataFactory";
import TimeLog from "../../../domain/tracking/TimeLog";

describe("<CalendarHeatmap />", () => {
  it("labels days with date, worked time and over/undertime", () => {
    const data = new CalendarHeatmapDataFactory([
      new TimeLog({
        startTime: new Date("2024-03-05T08:00:00"),
        endTime: new Date("2024-03-05T17:30:00"),
      }),
    ]).createData();
    render(<CalendarHeatmap data={data} />);

    expect(screen.getByLabelText("Calendar 2024")).toBeTruthy();
    expect(
      screen.getByLabelText("2024-03-05: 9:30 h worked (+1:30 h)")
    ).toBeTruthy();
    expect(screen.getByLabelText("2024-03-06: no time logs")).toBeTruthy();
  });

  it("opens scrolled to the latest worked week", () => {
    const data = new CalendarHeatmapDataFactory([
      new TimeLog({
        startTime: new Date("2024-12-10T08:00:00"),
        endTime: new Date("2024-12-10T17:00:00"),
      }),
    ]).createData();
    render(<CalendarHeatmap data={data} />);

    const scroller =
      screen.getByLabelText("Calendar 2024").parentElement!.parentElement!;
    // jsdom has no layout (visible width 0): the end of week 50 of 53
    expect(scroller.scrollLeft).toBe(30 + 50 * 17);
  });
});
