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
import CalendarHeatmap from "./calendar/CalendarHeatmap";
import CalendarHeatmapDataFactory from "./calendar/CalendarHeatmapDataFactory";
import TimeOfDayDiagram from "./timeofday/TimeOfDayDiagram";
import TimeOfDayDiagramDataFactory from "./timeofday/TimeOfDayDiagramDataFactory";
import { Grid } from "@mui/material";
import Workday from "../../domain/Workday";
import StreakStatistics from "../../domain/analysis/StreakStatistics";
import DomainDuration from "../../domain/analysis/Duration";

interface Props {
  timeLogs: TimeLog[];
}

export default function Analysis({ timeLogs }: Props) {
  const doneTimeLogs = timeLogs.filter((timeLog) => timeLog.isDone());

  const timeLogStatistics = new TimeLogStatistics(doneTimeLogs);

  const totalOvertimeMs = timeLogStatistics.getTotalOvertimeMs();
  const days = timeLogStatistics.getDays();

  const streakStatistics = new StreakStatistics(
    Workday.fromTimeLogs(doneTimeLogs)
  );
  const lateEndShare = streakStatistics.getLateEndShare();

  const weekdayData = new WeekdayDiagramDataFactory(doneTimeLogs).createData();
  const workingHoursData = new WorkingHoursDiagramDataFactory(
    doneTimeLogs
  ).createData();
  const timeOfDayData = new TimeOfDayDiagramDataFactory(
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
        <StatisticsCard title="current streak">
          {streakStatistics.getCurrentStreak()} d
        </StatisticsCard>
        <StatisticsCard title="longest streak">
          {streakStatistics.getLongestStreak()} d
        </StatisticsCard>
        <StatisticsCard title="deviation">
          {new DomainDuration(
            streakStatistics.getWorkTimeDeviationMs()
          ).getFormatted()}
        </StatisticsCard>
        <StatisticsCard title="late end">
          {lateEndShare === undefined
            ? "-"
            : `${Math.round(lateEndShare * 100)} %`}
        </StatisticsCard>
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
        <DiagramCard title="Time of day">
          <TimeOfDayDiagram data={timeOfDayData} />
        </DiagramCard>
        <DiagramCard title="History">
          <OvertimeDiagram data={overtimeData} />
        </DiagramCard>
      </Grid>
    </Fragment>
  );
}
