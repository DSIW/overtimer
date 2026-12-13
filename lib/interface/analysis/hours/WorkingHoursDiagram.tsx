import React, { Fragment, ReactElement } from "react";
import {
  Bar,
  BarChart,
  Tooltip,
  TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import { WorkingHoursDiagramEntryDto } from "../../../domain/insights/WorkingHoursDiagramDataFactory";
import OvertimerTooltip from "../OvertimerTooltip";
import { hourTicks } from "./hourTicks";

interface Props {
  data: WorkingHoursDiagramEntryDto[];
  width?: number;
}

function formatMinutes(minutes: number): string {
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

  const ticks = hourTicks(data.map((entry) => entry.range));

  return (
    <BarChart width={width} height={300} data={data}>
      <XAxis dataKey="weekdayShort" type="category" />
      <YAxis
        width={50}
        type="number"
        domain={[ticks[0], ticks[ticks.length - 1]]}
        ticks={ticks}
        tickFormatter={formatMinutes}
      />
      <Bar dataKey="range" fill="#1876D2" radius={4} />
      <Tooltip content={renderTooltip} />
    </BarChart>
  );
}
