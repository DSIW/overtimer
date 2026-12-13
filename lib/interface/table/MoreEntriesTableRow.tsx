import { visibleTimeRangeOptions } from "../../domain/tracking/time-ranges";
import SpannedTableRow from "./SpannedTableRow";

const TIME_RANGE_LABELS: Record<string, string> = {
  w4: "last 4w",
  w8: "last 8w",
  w12: "last 12w",
  w26: "last 26w",
  w52: "last 52w",
  ytd: "this year",
  q1: "Q1",
  q2: "Q2",
  q3: "Q3",
  q4: "Q4",
};

interface Props {
  count: number;
  timeRangeOptionId: string;
  onTimeRangeOptionChange: (optionId: string) => void;
}

export default function MoreEntriesTableRow({
  count,
  timeRangeOptionId,
  onTimeRangeOptionChange,
}: Props) {
  return (
    <SpannedTableRow>
      {count > 0 && <>{count} time logs are outdated. </>}
      Showing time logs for{" "}
      <select
        value={timeRangeOptionId}
        onChange={(event) => onTimeRangeOptionChange(event.target.value)}
        style={{
          border: "none",
          background: "transparent",
          color: "inherit",
          font: "inherit",
          cursor: "pointer",
        }}
      >
        {visibleTimeRangeOptions(new Date()).map((option) => (
          <option key={option.id} value={option.id}>
            {TIME_RANGE_LABELS[option.id]}
          </option>
        ))}
      </select>
      .
    </SpannedTableRow>
  );
}
