import StartButton from "./start-button/StartButton";
import FormDialog from "../form/FormDialog";
import React from "react";
import { usePopupState } from "material-ui-popup-state/hooks";
import StopButton from "./StopButton";
import TimeLog from "../../domain/tracking/TimeLog";

interface Props {
  currentTimeLog: TimeLog | undefined;
  isRunning: boolean;
  isOverdue: boolean;
  // resolves to false if no timer was started
  onClick: () => Promise<boolean | void>;
}

export default function StartStopButton({
  currentTimeLog,
  isRunning,
  isOverdue,
  onClick,
}: Props) {
  const dialogState = usePopupState({
    variant: "popover",
    popupId: "StartStopButton",
  });

  const color = isOverdue ? "secondary" : "primary";

  async function handleStart() {
    await onClick();
  }

  async function handleExtendedStart() {
    if ((await onClick()) !== false) {
      dialogState.open();
    }
  }

  function close() {
    dialogState.close();
  }

  return (
    <div style={{ marginTop: "1rem", width: "143px" }}>
      {isRunning ? (
        <StopButton color={color} onClick={onClick} />
      ) : (
        <StartButton
          color={color}
          onStart={handleStart}
          onExtendedStart={handleExtendedStart}
        />
      )}
      {/* appears once the started time log is persisted */}
      {currentTimeLog && (
        <FormDialog
          open={dialogState.isOpen}
          timeLog={currentTimeLog}
          onClose={close}
        />
      )}
    </div>
  );
}
