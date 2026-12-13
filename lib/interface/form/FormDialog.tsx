import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import TimeLog from "../../domain/tracking/TimeLog";
import TimeFields from "./TimeFields";
import ChangeEvent, { TimeLogEventTarget } from "./ChangeEvent";
import { updateTime } from "./formDialogReducer";
import useStateFromProps from "./useStateFromProps";
import useSaveTimeLog from "./useSaveTimeLog";

interface Props {
  open: boolean;
  timeLog: TimeLog;
  onClose?: () => void;
}

export default function FormDialog(props: Props) {
  const { open, onClose } = props;

  const [state, setState] = useStateFromProps(props.timeLog);

  const { refusal, save, clearRefusal } = useSaveTimeLog();

  const { timeLog, error } = state;

  function handleTime(event: ChangeEvent) {
    const { name, value } = event.target as TimeLogEventTarget;
    const [hours, minutes] = value.split(":");
    clearRefusal();

    setState(updateTime(state, { name, hours: +hours, minutes: +minutes }));
  }

  async function handleSubmit() {
    if (!error && timeLog.isValid(new Date())) {
      if (await save(timeLog)) {
        close();
      }
    }
  }

  function close() {
    clearRefusal();
    if (onClose) {
      onClose();
    }
  }

  return (
    <Dialog open={open} onClose={close} aria-labelledby="form-dialog-title">
      <DialogTitle id="form-dialog-title">Edit</DialogTitle>
      <DialogContent>
        <TimeFields timeLog={timeLog} error={error} onChange={handleTime} />
        {refusal && <Alert severity="error">{refusal}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={close} color="primary">
          Cancel
        </Button>
        <Button onClick={handleSubmit} color="primary" disabled={error}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
