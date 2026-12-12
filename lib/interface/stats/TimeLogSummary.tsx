import React from "react";
import { Box } from "@mui/material";
import TimeLog from "../../domain/TimeLog";
import Duration from "../Duration";
import TimeLogStatistics from "../../domain/TimeLogStatistics";
import StatisticsCard from "./StatisticsCard";
import StatisticsRow from "./StatisticsRow";

interface Props {
  timeLogs: TimeLog[];
}

export default function TimeLogSummary({ timeLogs }: Props) {
  const timeLogStatistics = new TimeLogStatistics(timeLogs);
  const weeklyOvertimeMs = timeLogStatistics.getWeeklyOvertimeMs();
  const totalOvertimeMs = timeLogStatistics.getTotalOvertimeMs();

  const showWeekly = weeklyOvertimeMs !== 0;

  return (
    <Box sx={{ width: "100%", py: 1 }}>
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
    </Box>
  );
}
