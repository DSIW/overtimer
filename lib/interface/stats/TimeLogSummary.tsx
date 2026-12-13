import React from "react";
import TimeLog from "../../domain/tracking/TimeLog";
import Duration from "../Duration";
import TimeLogStatistics from "../../domain/accounting/TimeLogStatistics";
import StatisticsCard from "./StatisticsCard";
import StatisticsRow from "./StatisticsRow";

interface Props {
  timeLogs: TimeLog[];
}

export default function TimeLogSummary({ timeLogs }: Props) {
  const timeLogStatistics = new TimeLogStatistics(timeLogs, new Date());
  const weeklyOvertimeMs = timeLogStatistics.getWeeklyOvertimeMs();
  const totalOvertimeMs = timeLogStatistics.getTotalOvertimeMs();

  const showWeekly = weeklyOvertimeMs !== 0;

  return (
    <StatisticsRow>
      {showWeekly && (
        <StatisticsCard title="week overtime">
          <Duration milliseconds={weeklyOvertimeMs} />
        </StatisticsCard>
      )}
      <StatisticsCard title="total overtime" href="/analysis">
        <Duration milliseconds={totalOvertimeMs} />
      </StatisticsCard>
    </StatisticsRow>
  );
}
