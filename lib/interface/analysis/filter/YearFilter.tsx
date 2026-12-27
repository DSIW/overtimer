import { SelectChangeEvent } from "@mui/material/Select";
import React, { Fragment, ReactElement, useMemo, useState } from "react";
import TimeLog from "../../../domain/tracking/TimeLog";
import _ from "lodash";
import YearSelect, { ALL_YEARS } from "./YearSelect";
import { Box } from "@mui/material";

interface Props {
  timeLogs: TimeLog[];
  children: (timeLogs: TimeLog[]) => ReactElement;
}

export default function YearFilter(props: Props) {
  const years = _.reverse(
    _.uniq(
      props.timeLogs.map((timeLog) => {
        return timeLog.startTime.getFullYear();
      })
    )
  );

  const currentYear = new Date().getFullYear();
  const defaultYear = years.includes(currentYear) ? currentYear : ALL_YEARS;

  const [selectedYear, setSelectedYear] = useState<string | undefined>();

  // keep the worker's selection as long as that year still has time logs
  const selectionIsAvailable =
    selectedYear !== undefined &&
    (selectedYear === ALL_YEARS || years.includes(parseInt(selectedYear)));
  const yearFilter = selectionIsAvailable ? selectedYear : "" + defaultYear;

  const timeLogs = useMemo(() => {
    if (yearFilter === ALL_YEARS) return props.timeLogs;
    const year = parseInt(yearFilter);
    return props.timeLogs.filter((log) => log.startTime.getFullYear() === year);
  }, [props.timeLogs, yearFilter]);

  function handleYearSelect(event: SelectChangeEvent) {
    setSelectedYear(event.target.value);
  }

  return (
    <Fragment>
      <Box
        style={{
          display: "flex",
          justifyContent: "right",
          alignItems: "center",
          width: "100%",
        }}
      >
        <YearSelect
          value={yearFilter}
          onChange={handleYearSelect}
          years={years}
        />
      </Box>
      {props.children(timeLogs)}
    </Fragment>
  );
}
