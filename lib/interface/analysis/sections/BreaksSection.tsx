import React, { Fragment } from "react";
import BreakStatistics from "../../../domain/insights/BreakStatistics";
import Duration from "../../Duration";
import SectionHeading from "../SectionHeading";
import StatisticsTile from "../StatisticsTile";
import StatisticsTileRow from "../StatisticsTileRow";

interface Props {
  statistics: BreakStatistics;
}

export default function BreaksSection({ statistics }: Props) {
  if (!statistics.hasData()) {
    return null;
  }

  return (
    <Fragment>
      <SectionHeading>Breaks</SectionHeading>
      <StatisticsTileRow>
        <StatisticsTile title="typical break per day">
          <Duration milliseconds={statistics.getMedianPauseMs()} />
        </StatisticsTile>
        <StatisticsTile title="typical breaks per day">
          {statistics.getMedianBreakCount()}
        </StatisticsTile>
        <StatisticsTile title="typical longest stretch">
          <Duration milliseconds={statistics.getMedianLongestStretchMs()} />
        </StatisticsTile>
        <StatisticsTile title="record stretch">
          <Duration milliseconds={statistics.getMaxLongestStretchMs()} />
        </StatisticsTile>
      </StatisticsTileRow>
    </Fragment>
  );
}
