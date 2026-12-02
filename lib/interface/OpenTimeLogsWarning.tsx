import { AlertTitle, Button } from "@mui/material";
import Alert from "@mui/material/Alert";
import { timerApplicationService } from "../application/TimerApplicationService";
import { useOpenTimeLogsBeforeToday } from "./hooks/useOpenTimeLogsBeforeToday";

export default function OpenTimeLogsWarning() {
  const openTimeLogs = useOpenTimeLogsBeforeToday();

  if (openTimeLogs.length === 0) {
    return null;
  }

  const count = openTimeLogs.length;

  return (
    <div style={{ width: "100%", marginBottom: "2rem" }}>
      <Alert
        severity="warning"
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() =>
              timerApplicationService.closeOpenTimeLogsBeforeToday()
            }
          >
            CLOSE
          </Button>
        }
      >
        <AlertTitle>
          {count === 1
            ? "A time log from an earlier day is still running"
            : `${count} time logs from earlier days are still running`}
        </AlertTitle>
        A timer cannot be started while one is running. Closing ends each of
        them at the end of the day it started on.
      </Alert>
    </div>
  );
}
