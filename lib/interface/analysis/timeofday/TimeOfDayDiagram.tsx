import React, { ReactElement } from "react";
import { alpha, useTheme } from "@mui/material";
import {
  TimeOfDayCellDto,
  TimeOfDayDiagramDto,
} from "../../../domain/insights/TimeOfDayDiagramDataFactory";

interface Props {
  data: TimeOfDayDiagramDto;
  width?: number;
}

const WEEKDAY_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function cellLabel(cell: TimeOfDayCellDto): string {
  return `${cell.weekday}, ${formatHour(cell.hour)}: ${Math.round(
    cell.minutes
  )} min`;
}

export default function TimeOfDayDiagram({ data }: Props): ReactElement {
  const theme = useTheme();

  if (data.cells.length === 0) {
    return <p>No data</p>;
  }

  return (
    <div
      role="table"
      aria-label="Time worked by hour of day and weekday"
      style={{
        display: "grid",
        gridTemplateColumns: "3.5rem repeat(7, 1fr)",
        gap: 2,
      }}
    >
      <div role="row" style={{ display: "contents" }}>
        <span role="columnheader" />
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            role="columnheader"
            style={{ textAlign: "center", color: theme.palette.text.secondary }}
          >
            {label}
          </span>
        ))}
      </div>
      {data.hours.map((hour) => (
        <div key={hour} role="row" style={{ display: "contents" }}>
          <span
            role="rowheader"
            style={{ color: theme.palette.text.secondary }}
          >
            {formatHour(hour)}
          </span>
          {data.cells
            .filter((cell) => cell.hour === hour)
            .map((cell) => (
              <div
                key={cell.weekday}
                role="cell"
                aria-label={cellLabel(cell)}
                title={cellLabel(cell)}
                style={{
                  height: 24,
                  borderRadius: 3,
                  background:
                    cell.minutes > 0
                      ? alpha(
                          theme.palette.primary.main,
                          0.1 + 0.9 * cell.intensity
                        )
                      : theme.palette.action.hover,
                }}
              />
            ))}
        </div>
      ))}
    </div>
  );
}
