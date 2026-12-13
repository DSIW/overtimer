import React, { Fragment } from "react";
import DomainDuration from "../../../domain/shared/Duration";
import StreakStatistics from "../../../domain/insights/StreakStatistics";
import SectionHeading from "../SectionHeading";
import StatisticsTile from "../StatisticsTile";
import StatisticsTileRow from "../StatisticsTileRow";

interface Props {
  statistics: StreakStatistics;
}

export default function ConsistencySection({ statistics }: Props) {
  const lateEndShare = statistics.getLateEndShare();

  return (
    <Fragment>
      <SectionHeading>Consistency</SectionHeading>
      <StatisticsTileRow>
        <StatisticsTile title="current streak">
          {statistics.getCurrentStreak()} d
        </StatisticsTile>
        <StatisticsTile title="longest streak">
          {statistics.getLongestStreak()} d
        </StatisticsTile>
        <StatisticsTile title="daily variation">
          {new DomainDuration(
            statistics.getWorkTimeDeviationMs()
          ).getFormatted()}
        </StatisticsTile>
        <StatisticsTile title="ended later than usual">
          {lateEndShare === undefined
            ? "-"
            : `${Math.round(lateEndShare * 100)} %`}
        </StatisticsTile>
      </StatisticsTileRow>
    </Fragment>
  );
}
