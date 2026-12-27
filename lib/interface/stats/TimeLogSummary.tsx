import React, { useMemo } from "react";
import { startOfToday } from "date-fns";
import TimeLog from "../../domain/tracking/TimeLog";
import Duration from "../Duration";
import TimeLogStatistics from "../../domain/accounting/TimeLogStatistics";
import StatisticsCard from "./StatisticsCard";
import StatisticsRow from "./StatisticsRow";

interface Props {
  timeLogs: TimeLog[];
}

export default function TimeLogSummary({ timeLogs }: Props) {
  // A short day starts counting against the balance after local midnight.
  const today = startOfToday().getTime();
  const { weeklyOvertimeMs, totalOvertimeMs } = useMemo(() => {
    const statistics = new TimeLogStatistics(timeLogs, new Date(today));
    return {
      weeklyOvertimeMs: statistics.getWeeklyOvertimeMs(),
      totalOvertimeMs: statistics.getTotalOvertimeMs(),
    };
  }, [timeLogs, today]);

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
