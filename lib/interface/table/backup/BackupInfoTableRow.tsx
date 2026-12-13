import Alert from "@mui/material/Alert";
import React from "react";
import TimeLog from "../../../domain/tracking/TimeLog";
import { todayWorkdayEnd } from "../../../domain/accounting/accounting-settings";
import { format } from "date-fns";
import { TableCell, TableRow } from "@mui/material";
import { TIME_FORMAT } from "../../../domain/shared/date-formats";

interface Props {
  timeLogs: TimeLog[];
}

const formattedWorkdayEnd = format(todayWorkdayEnd(new Date()), TIME_FORMAT);
const WARNING_MESSAGE = `Time logs are automatically exported after ${formattedWorkdayEnd}.`;

export default function BackupInfoTableRow({ timeLogs }: Props) {
  if (timeLogs.length <= 0) {
    return null;
  }

  return (
    <TableRow>
      <TableCell colSpan={3} style={{ padding: "0" }}>
        <Alert severity="info" style={{ borderRadius: "0" }}>
          {WARNING_MESSAGE}
        </Alert>
      </TableCell>
    </TableRow>
  );
}
