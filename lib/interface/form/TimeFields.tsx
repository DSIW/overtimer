import TimeLog from "../../domain/tracking/TimeLog";
import ChangeEvent from "./ChangeEvent";
import { TimeField } from "./TimeField";

interface Props {
  timeLog: TimeLog;
  error: boolean;
  onChange: (event: ChangeEvent) => void;
}

/** Start and, once stopped, end of a time log. */
export default function TimeFields({ timeLog, error, onChange }: Props) {
  return (
    <>
      <TimeField
        name="startTime"
        label="Start"
        defaultTime={timeLog.startTime}
        error={error}
        onChange={onChange}
      />
      {timeLog.endTime && (
        <TimeField
          name="endTime"
          label="End"
          defaultTime={timeLog.endTime}
          error={error}
          onChange={onChange}
        />
      )}
    </>
  );
}
