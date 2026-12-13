import TimeLog from "../../domain/TimeLog";
import TimeLogStatistics from "../../domain/TimeLogStatistics";
import OvertimeForecast from "../../domain/OvertimeForecast";
import Workday from "../../domain/Workday";
import BreakStatistics from "../../domain/analysis/BreakStatistics";
import StreakStatistics from "../../domain/analysis/StreakStatistics";
import CalendarHeatmapDataFactory from "./calendar/CalendarHeatmapDataFactory";
import OvertimeRatioDiagramDataFactory from "./days/OvertimeRatioDiagramDataFactory";
import OvertimeDiagramDataFactory from "./history/OvertimeDiagramDataFactory";
import WorkingHoursDiagramDataFactory from "./hours/WorkingHoursDiagramDataFactory";
import TimeOfDayDiagramDataFactory from "./timeofday/TimeOfDayDiagramDataFactory";
import WeekdayDiagramDataFactory from "./weekday/WeekdayDiagramDataFactory";

/** Everything the analysis page shows. Running time logs are left out. */
export function analysisData(timeLogs: TimeLog[]) {
  const doneTimeLogs = timeLogs.filter((timeLog) => timeLog.isDone());
  const workdays = Workday.fromTimeLogs(doneTimeLogs);

  return {
    overtime: overtimeData(doneTimeLogs),
    breaks: new BreakStatistics(workdays),
    consistency: new StreakStatistics(workdays, new Date()),
    patterns: patternsData(doneTimeLogs),
  };
}

function overtimeData(doneTimeLogs: TimeLog[]) {
  const statistics = new TimeLogStatistics(doneTimeLogs, new Date());
  const forecast = new OvertimeForecast(doneTimeLogs, new Date());

  return {
    totalMs: statistics.getTotalOvertimeMs(),
    days: statistics.getDays(),
    weeklyAverageMs: forecast.getAverageWeeklyOvertimeMs(),
    projectedMs: forecast.getProjectedBalanceMs(),
    history: new OvertimeDiagramDataFactory(doneTimeLogs).createData(),
  };
}

function patternsData(doneTimeLogs: TimeLog[]) {
  return {
    ratio: new OvertimeRatioDiagramDataFactory(doneTimeLogs).createData(),
    weekday: new WeekdayDiagramDataFactory(doneTimeLogs).createData(),
    workingHours: new WorkingHoursDiagramDataFactory(doneTimeLogs).createData(),
    calendar: new CalendarHeatmapDataFactory(doneTimeLogs).createData(),
    timeOfDay: new TimeOfDayDiagramDataFactory(doneTimeLogs).createData(),
  };
}
