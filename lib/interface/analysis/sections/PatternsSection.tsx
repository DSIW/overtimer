import React, { Fragment } from "react";
import { Grid } from "@mui/material";
import type { analysisData } from "../analysis-data";
import CalendarHeatmap from "../calendar/CalendarHeatmap";
import OvertimeRatioDiagram from "../days/OvertimeRatioDiagram";
import DiagramCard from "../DiagramCard";
import WorkingHoursDiagram from "../hours/WorkingHoursDiagram";
import SectionHeading from "../SectionHeading";
import TimeOfDayDiagram from "../timeofday/TimeOfDayDiagram";
import WeekdayDiagram from "../weekday/WeekdayDiagram";

interface Props {
  data: ReturnType<typeof analysisData>["patterns"];
}

export default function PatternsSection({ data }: Props) {
  return (
    <Fragment>
      <SectionHeading>Patterns</SectionHeading>
      <Grid container sx={{ width: "100%", gap: 2, mt: 1 }}>
        <DiagramCard title="Overtime days">
          <OvertimeRatioDiagram data={data.ratio} />
        </DiagramCard>
        <DiagramCard title="By weekday">
          <WeekdayDiagram data={data.weekday} />
        </DiagramCard>
        <DiagramCard title="Working hours">
          <WorkingHoursDiagram data={data.workingHours} />
        </DiagramCard>
        <DiagramCard title="Calendar">
          <CalendarHeatmap data={data.calendar} />
        </DiagramCard>
        <DiagramCard title="Time of day">
          <TimeOfDayDiagram data={data.timeOfDay} />
        </DiagramCard>
      </Grid>
    </Fragment>
  );
}
