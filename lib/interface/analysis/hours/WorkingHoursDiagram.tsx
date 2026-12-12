import React, { Fragment, ReactElement } from "react";
import {
  Bar,
  BarChart,
  Tooltip,
  TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import { WorkingHoursDiagramEntryDto } from "./WorkingHoursDiagramDataFactory";
import OvertimerTooltip from "../OvertimerTooltip";

interface Props {
  data: WorkingHoursDiagramEntryDto[];
  width?: number;
}

export function formatMinutes(minutes: number): string {
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export default function WorkingHoursDiagram({
  data,
  width,
}: Props): ReactElement {
  function renderTooltip(props: TooltipContentProps): ReactElement {
    return (
      <OvertimerTooltip {...props}>
        {(entry: WorkingHoursDiagramEntryDto) => (
          <Fragment>
            <strong>{entry.weekday}</strong>
            <p>Start: {formatMinutes(entry.start)}</p>
            <p>End: {formatMinutes(entry.end)}</p>
          </Fragment>
        )}
      </OvertimerTooltip>
    );
  }

  return (
    <BarChart width={width} height={300} data={data}>
      <XAxis dataKey="weekdayShort" type="category" />
      <YAxis
        width={50}
        type="number"
        domain={[
          (min: number) => Math.max(0, Math.floor(min / 60) * 60 - 60),
          (max: number) => Math.min(1440, Math.ceil(max / 60) * 60 + 60),
        ]}
        tickFormatter={formatMinutes}
      />
      <Bar dataKey="range" fill="#1876D2" radius={4} />
      <Tooltip content={renderTooltip} />
    </BarChart>
  );
}
