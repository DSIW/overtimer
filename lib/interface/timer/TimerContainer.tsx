import "react-circular-progressbar/dist/styles.css";
import TimeLog from "../../domain/tracking/TimeLog";
import React, { useEffect, useState } from "react";
import { useSnackbar } from "notistack";
import Timer from "./Timer";
import { timerApplicationService } from "../../application/TimerApplicationService";
import useWindowFocus from "use-window-focus";
import { timerState } from "../../domain/accounting/timer-state";
import useTimerNotification from "./useTimerNotification";
import Duration from "../../domain/shared/Duration";

interface Props {
  timeLogs: TimeLog[];
}

export default function TimerContainer({ timeLogs }: Props) {
  const currentTimeLog = timeLogs.find((timeLog) => timeLog.isRunning());

  const { enqueueSnackbar } = useSnackbar();

  // Update on focus for reset after midnight
  useWindowFocus();

  const { isRunning, value, isOverdue, pauseMs } = timerState(
    timeLogs,
    new Date()
  );

  // Re-render every second while the shown time changes: running or pausing
  const [, setTick] = useState(0);
  const isTicking = isRunning || pauseMs !== undefined;
  useEffect(() => {
    if (!isTicking) {
      return;
    }
    const interval = setInterval(() => setTick((tick) => tick + 1), 1000);
    return () => clearInterval(interval);
  }, [isTicking]);

  const formattedDuration = new Duration(value).getFormattedMaxHours();

  useTimerNotification(
    isRunning,
    isOverdue ? "Stop working!" : `${formattedDuration} remaining`
  );

  async function handleStartStop(): Promise<boolean | void> {
    if (currentTimeLog) {
      await timerApplicationService.stop(currentTimeLog);
    } else {
      const started = await timerApplicationService.start();
      if (!started) {
        enqueueSnackbar("A time log already covers the current time.", {
          variant: "error",
        });
      }
      return started;
    }
  }

  return (
    <Timer
      timeLogs={timeLogs}
      currentTimeLog={currentTimeLog}
      onClick={handleStartStop}
    />
  );
}
