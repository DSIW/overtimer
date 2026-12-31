import React, { Fragment, useMemo } from "react";
import { startOfToday } from "date-fns";
import TimeLog from "../../domain/tracking/TimeLog";
import { analysisData } from "./analysis-data";
import BreaksSection from "./sections/BreaksSection";
import ConsistencySection from "./sections/ConsistencySection";
import OvertimeSection from "./sections/OvertimeSection";
import PatternsSection from "./sections/PatternsSection";

interface Props {
  timeLogs: TimeLog[];
}

export default function Analysis({ timeLogs }: Props) {
  const today = startOfToday().getTime();
  const data = useMemo(
    () => analysisData(timeLogs, new Date(today)),
    [timeLogs, today]
  );

  return (
    <Fragment>
      <OvertimeSection data={data.overtime} />
      <BreaksSection statistics={data.breaks} />
      <ConsistencySection statistics={data.consistency} />
      <PatternsSection data={data.patterns} />
    </Fragment>
  );
}
