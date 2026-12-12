import { render, screen } from "@testing-library/react";
import CalendarHeatmap from "./CalendarHeatmap";
import CalendarHeatmapDataFactory from "./CalendarHeatmapDataFactory";
import TimeLog from "../../../domain/TimeLog";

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
});
