import {
  CircularProgressbarWithChildren,
  buildStyles,
} from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import TimeLog from "../../domain/TimeLog";
import Time from "./Time";
import PauseIndicator from "./PauseIndicator";
import ForecastIndicator from "./ForecastIndicator";
import StartStopButton from "./StartStopButton";
import TimeLogStatistics from "../../domain/TimeLogStatistics";
import { useTheme } from "@mui/material";

interface Props {
  timeLogs: TimeLog[];
  currentTimeLog: TimeLog | undefined;
  onClick: () => Promise<boolean | void>;
}

const GRAY = "#dddddd";
const DIAMETER = 250;

export default function Timer({ timeLogs, currentTimeLog, onClick }: Props) {
  const theme = useTheme();

  const blue = theme.palette.primary.main;
  const red = theme.palette.secondary.main;

  const statistics = new TimeLogStatistics(timeLogs);

  const { isRunning, value, percentage, isOverdue, pauseMs, endForecast } =
    statistics.getTimerValues();

  // The pause (stopped) and the forecast (running) are never shown together.
  const hasIndicator = pauseMs !== undefined || endForecast !== undefined;

  const color = isOverdue ? red : blue;

  const progressStyles = buildStyles({ pathColor: color, trailColor: GRAY });

  return (
    <>
      <div style={{ width: DIAMETER, height: DIAMETER }}>
        <CircularProgressbarWithChildren
          value={percentage}
          strokeWidth={4}
          styles={progressStyles}
        >
          {pauseMs !== undefined && <PauseIndicator milliseconds={pauseMs} />}
          {endForecast && <ForecastIndicator endTime={endForecast} />}

          <div
            style={{
              color,
              fontSize: "2em",
              marginTop: hasIndicator ? "0.25rem" : "3rem",
            }}
          >
            <Time milliseconds={value} />
          </div>

          <StartStopButton
            currentTimeLog={currentTimeLog}
            isRunning={isRunning}
            isOverdue={isOverdue}
            onClick={onClick}
          />
        </CircularProgressbarWithChildren>
      </div>
    </>
  );
}
