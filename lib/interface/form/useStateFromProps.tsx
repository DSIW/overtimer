import TimeLog from "../../domain/tracking/TimeLog";
import { State } from "./formDialogReducer";
import { Dispatch, useState } from "react";

/** Form state for a time log, reset when another time log is passed in. */
export default function useStateFromProps(
  timeLog: TimeLog
): [State, Dispatch<State>] {
  const initial: State = {
    timeLog,
    error: false,
  };

  const [state, setState] = useState(initial);
  const [source, setSource] = useState(timeLog);

  // adjust during render instead of in an effect, see
  // https://react.dev/learn/you-might-not-need-an-effect
  if (source !== timeLog) {
    setSource(timeLog);
    setState(initial);
  }

  return [state, setState];
}
