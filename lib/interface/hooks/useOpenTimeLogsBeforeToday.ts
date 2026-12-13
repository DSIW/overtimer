import { useLiveQuery } from "dexie-react-hooks";
import TimeLog from "../../domain/tracking/TimeLog";
import { timerApplicationService } from "../../application/TimerApplicationService";

/** Running time logs from earlier days, regardless of the selected range. */
export function useOpenTimeLogsBeforeToday() {
  return useLiveQuery(
    () => timerApplicationService.getOpenTimeLogsBeforeToday(),
    [],
    [] as TimeLog[]
  );
}
