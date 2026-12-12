import React, { Fragment } from "react";
import WeekdayDiagramDataFactory from "./weekday/WeekdayDiagramDataFactory";
import TimeLog from "../../domain/TimeLog";
import OvertimeDiagramDataFactory from "./history/OvertimeDiagramDataFactory";
import StatisticsCard from "../stats/StatisticsCard";
import TimeLogStatistics from "../../domain/TimeLogStatistics";
import OvertimeDiagram from "./history/OvertimeDiagram";
import Duration from "../Duration";
import StatisticsRow from "../stats/StatisticsRow";
import WeekdayDiagram from "./weekday/WeekdayDiagram";
import DiagramCard from "./DiagramCard";
import OvertimeRatioDiagram from "./days/OvertimeRatioDiagram";
import OvertimeRatioDiagramDataFactory from "./days/OvertimeRatioDiagramDataFactory";
import WorkingHoursDiagram from "./hours/WorkingHoursDiagram";
import WorkingHoursDiagramDataFactory from "./hours/WorkingHoursDiagramDataFactory";
import OvertimeForecast from "../../domain/OvertimeForecast";
import CalendarHeatmap from "./calendar/CalendarHeatmap";
import CalendarHeatmapDataFactory from "./calendar/CalendarHeatmapDataFactory";
import { Grid } from "@mui/material";

interface Props {
  timeLogs: TimeLog[];
}

function DaysOff({ milliseconds }: { milliseconds: number }) {
  const days = Math.round(OvertimeForecast.toDaysOff(milliseconds) * 10) / 10;
  return <span>{`${days} ${Math.abs(days) === 1 ? "day" : "days"}`}</span>;
}

export default function Analysis({ timeLogs }: Props) {
  const doneTimeLogs = timeLogs.filter((timeLog) => timeLog.isDone());

  const timeLogStatistics = new TimeLogStatistics(doneTimeLogs);

  const totalOvertimeMs = timeLogStatistics.getTotalOvertimeMs();
  const days = timeLogStatistics.getDays();

  const forecast = new OvertimeForecast(doneTimeLogs);
  const projectedMs = forecast.getProjectedBalanceMs();

  const weekdayData = new WeekdayDiagramDataFactory(doneTimeLogs).createData();
  const workingHoursData = new WorkingHoursDiagramDataFactory(
    doneTimeLogs
  ).createData();
  const overtimeData = new OvertimeDiagramDataFactory(
    doneTimeLogs
  ).createData();
  const ratioData = new OvertimeRatioDiagramDataFactory(
    doneTimeLogs
  ).createData();

  const calendarData = new CalendarHeatmapDataFactory(
    doneTimeLogs
  ).createData();

  return (
    <Fragment>
      <StatisticsRow>
        <StatisticsCard title="total overtime">
          <Duration milliseconds={totalOvertimeMs} />
        </StatisticsCard>
        <StatisticsCard title="days">{days}</StatisticsCard>
      </StatisticsRow>
      <StatisticsRow>
        <StatisticsCard title="overtime as days off">
          <DaysOff milliseconds={totalOvertimeMs} />
        </StatisticsCard>
        <StatisticsCard title="avg. weekly overtime">
          <Duration milliseconds={forecast.getAverageWeeklyOvertimeMs()} />
        </StatisticsCard>
        {projectedMs !== undefined && (
          <StatisticsCard title="in 4 weeks">
            <Duration milliseconds={projectedMs} /> (
            <DaysOff milliseconds={projectedMs} />)
          </StatisticsCard>
        )}
      </StatisticsRow>
      <Grid container sx={{ gap: 2 }}>
        <DiagramCard title="Days">
          <OvertimeRatioDiagram data={ratioData} />
        </DiagramCard>
        <DiagramCard title="Weekday">
          <WeekdayDiagram data={weekdayData} />
        </DiagramCard>
        <DiagramCard title="Working hours">
          <WorkingHoursDiagram data={workingHoursData} />
        </DiagramCard>
        <DiagramCard title="Calendar">
          <CalendarHeatmap data={calendarData} />
        </DiagramCard>
        <DiagramCard title="History">
          <OvertimeDiagram data={overtimeData} />
        </DiagramCard>
      </Grid>
    </Fragment>
  );
}
