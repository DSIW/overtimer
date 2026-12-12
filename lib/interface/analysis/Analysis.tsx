import React, { Fragment } from "react";
import WeekdayDiagramDataFactory from "./weekday/WeekdayDiagramDataFactory";
import TimeLog from "../../domain/TimeLog";
import OvertimeDiagramDataFactory from "./history/OvertimeDiagramDataFactory";
import StatisticsTile from "./StatisticsTile";
import TimeLogStatistics from "../../domain/TimeLogStatistics";
import OvertimeDiagram from "./history/OvertimeDiagram";
import Duration from "../Duration";
import StatisticsTileRow from "./StatisticsTileRow";
import SectionHeading from "./SectionHeading";
import WeekdayDiagram from "./weekday/WeekdayDiagram";
import DiagramCard from "./DiagramCard";
import OvertimeRatioDiagram from "./days/OvertimeRatioDiagram";
import OvertimeRatioDiagramDataFactory from "./days/OvertimeRatioDiagramDataFactory";
import WorkingHoursDiagram from "./hours/WorkingHoursDiagram";
import WorkingHoursDiagramDataFactory from "./hours/WorkingHoursDiagramDataFactory";
import OvertimeForecast from "../../domain/OvertimeForecast";
import BreakStatistics from "../../domain/analysis/BreakStatistics";
import Workday from "../../domain/Workday";
import CalendarHeatmap from "./calendar/CalendarHeatmap";
import CalendarHeatmapDataFactory from "./calendar/CalendarHeatmapDataFactory";
import TimeOfDayDiagram from "./timeofday/TimeOfDayDiagram";
import TimeOfDayDiagramDataFactory from "./timeofday/TimeOfDayDiagramDataFactory";
import { Grid } from "@mui/material";
import StreakStatistics from "../../domain/analysis/StreakStatistics";
import DomainDuration from "../../domain/analysis/Duration";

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
  const workdays = Workday.fromTimeLogs(doneTimeLogs);
  const streakStatistics = new StreakStatistics(workdays);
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

  const breakStatistics = new BreakStatistics(workdays);
  const calendarData = new CalendarHeatmapDataFactory(
    doneTimeLogs
  ).createData();

  return (
    <Fragment>
      <SectionHeading>Overtime</SectionHeading>
      <StatisticsTileRow>
        <StatisticsTile title="total overtime">
          <Duration milliseconds={totalOvertimeMs} />
        </StatisticsTile>
        <StatisticsTile title="days worked">{days}</StatisticsTile>
      </StatisticsTileRow>
      <StatisticsTileRow>
        <StatisticsTile title="as days off">
          <DaysOff milliseconds={totalOvertimeMs} />
        </StatisticsTile>
        <StatisticsTile title="weekly average">
          <Duration milliseconds={forecast.getAverageWeeklyOvertimeMs()} />
        </StatisticsTile>
        {projectedMs !== undefined && (
          <StatisticsTile title="expected in 4 weeks">
            <Duration milliseconds={projectedMs} /> (
            <DaysOff milliseconds={projectedMs} />)
          </StatisticsTile>
        )}
      </StatisticsTileRow>
      <Grid container sx={{ width: "100%", mt: 1 }}>
        <DiagramCard title="Overtime history">
          <OvertimeDiagram data={overtimeData} />
        </DiagramCard>
      </Grid>
      {breakStatistics.hasData() && <SectionHeading>Breaks</SectionHeading>}
      {breakStatistics.hasData() && (
        <StatisticsTileRow>
          <StatisticsTile title="typical break per day">
            <Duration milliseconds={breakStatistics.getMedianPauseMs()} />
          </StatisticsTile>
          <StatisticsTile title="typical breaks per day">
            {breakStatistics.getMedianBreakCount()}
          </StatisticsTile>
          <StatisticsTile title="typical longest stretch">
            <Duration
              milliseconds={breakStatistics.getMedianLongestStretchMs()}
            />
          </StatisticsTile>
          <StatisticsTile title="record stretch">
            <Duration milliseconds={breakStatistics.getMaxLongestStretchMs()} />
          </StatisticsTile>
        </StatisticsTileRow>
      )}
      <SectionHeading>Consistency</SectionHeading>
      <StatisticsTileRow>
        <StatisticsTile title="current streak">
          {streakStatistics.getCurrentStreak()} d
        </StatisticsTile>
        <StatisticsTile title="longest streak">
          {streakStatistics.getLongestStreak()} d
        </StatisticsTile>
        <StatisticsTile title="daily variation">
          {new DomainDuration(
            streakStatistics.getWorkTimeDeviationMs()
          ).getFormatted()}
        </StatisticsTile>
        <StatisticsTile title="ended later than usual">
          {lateEndShare === undefined
            ? "-"
            : `${Math.round(lateEndShare * 100)} %`}
        </StatisticsTile>
      </StatisticsTileRow>
      <SectionHeading>Patterns</SectionHeading>
      <Grid container sx={{ width: "100%", gap: 2, mt: 1 }}>
        <DiagramCard title="Overtime days">
          <OvertimeRatioDiagram data={ratioData} />
        </DiagramCard>
        <DiagramCard title="By weekday">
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
      </Grid>
    </Fragment>
  );
}
