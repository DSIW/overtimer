import TimeLog from "../../domain/tracking/TimeLog";
import TimeLogStatistics from "../../domain/accounting/TimeLogStatistics";
import OvertimeForecast from "../../domain/accounting/OvertimeForecast";
import Workday from "../../domain/accounting/Workday";
import BreakStatistics from "../../domain/insights/BreakStatistics";
import StreakStatistics from "../../domain/insights/StreakStatistics";
import CalendarHeatmapDataFactory from "../../domain/insights/CalendarHeatmapDataFactory";
import OvertimeRatioDiagramDataFactory from "../../domain/insights/OvertimeRatioDiagramDataFactory";
import OvertimeDiagramDataFactory from "../../domain/insights/OvertimeDiagramDataFactory";
import WorkingHoursDiagramDataFactory from "../../domain/insights/WorkingHoursDiagramDataFactory";
import TimeOfDayDiagramDataFactory from "../../domain/insights/TimeOfDayDiagramDataFactory";
import WeekdayDiagramDataFactory from "../../domain/insights/WeekdayDiagramDataFactory";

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
    history: new OvertimeDiagramDataFactory(
      doneTimeLogs,
      new Date()
    ).createData(),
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
