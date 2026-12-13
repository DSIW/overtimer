import React, { Fragment } from "react";
import { Grid } from "@mui/material";
import OvertimeForecast from "../../../domain/accounting/OvertimeForecast";
import Duration from "../../Duration";
import type { analysisData } from "../analysis-data";
import DiagramCard from "../DiagramCard";
import OvertimeDiagram from "../history/OvertimeDiagram";
import SectionHeading from "../SectionHeading";
import StatisticsTile from "../StatisticsTile";
import StatisticsTileRow from "../StatisticsTileRow";

interface Props {
  data: ReturnType<typeof analysisData>["overtime"];
}

function DaysOff({ milliseconds }: { milliseconds: number }) {
  const days = Math.round(OvertimeForecast.toDaysOff(milliseconds) * 10) / 10;
  return <span>{`${days} ${Math.abs(days) === 1 ? "day" : "days"}`}</span>;
}

export default function OvertimeSection({ data }: Props) {
  return (
    <Fragment>
      <SectionHeading>Overtime</SectionHeading>
      <StatisticsTileRow>
        <StatisticsTile title="total overtime">
          <Duration milliseconds={data.totalMs} />
        </StatisticsTile>
        <StatisticsTile title="days worked">{data.days}</StatisticsTile>
      </StatisticsTileRow>
      <StatisticsTileRow>
        <StatisticsTile title="as days off">
          <DaysOff milliseconds={data.totalMs} />
        </StatisticsTile>
        <StatisticsTile title="weekly average">
          <Duration milliseconds={data.weeklyAverageMs} />
        </StatisticsTile>
        {data.projectedMs !== undefined && (
          <StatisticsTile title="expected in 4 weeks">
            <Duration milliseconds={data.projectedMs} /> (
            <DaysOff milliseconds={data.projectedMs} />)
          </StatisticsTile>
        )}
      </StatisticsTileRow>
      <Grid container sx={{ width: "100%", mt: 1 }}>
        <DiagramCard title="Overtime history">
          <OvertimeDiagram data={data.history} />
        </DiagramCard>
      </Grid>
    </Fragment>
  );
}
