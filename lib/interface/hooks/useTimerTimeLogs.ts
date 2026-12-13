import { useLiveQuery } from "dexie-react-hooks";
import TimeLog from "../../domain/tracking/TimeLog";
import { timeLogApplicationService } from "../../application/TimeLogApplicationService";

/** Today's and all running time logs, regardless of the selected range. */
export function useTimerTimeLogs() {
  return useLiveQuery(
    () => timeLogApplicationService.getTimerTimeLogs(),
    [],
    [] as TimeLog[]
  );
}
