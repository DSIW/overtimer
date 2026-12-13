import React from "react";
import { render, screen } from "@testing-library/react";
import * as DateFns from "date-fns";
import TimeLog from "../../../domain/tracking/TimeLog";
import TimeOfDayDiagram from "./TimeOfDayDiagram";
import TimeOfDayDiagramDataFactory from "../../../domain/insights/TimeOfDayDiagramDataFactory";

describe("TimeOfDayDiagram", () => {
  it("labels each cell with weekday, hour and minutes", () => {
    const data = new TimeOfDayDiagramDataFactory([
      new TimeLog({
        startTime: DateFns.parseISO("2022-08-01T08:30:00"),
        endTime: DateFns.parseISO("2022-08-01T09:15:00"),
      }),
    ]).createData();
    render(<TimeOfDayDiagram data={data} />);
    expect(screen.getByLabelText("Monday, 08:00: 30 min")).toBeTruthy();
    expect(screen.getByLabelText("Monday, 09:00: 15 min")).toBeTruthy();
  });
});
