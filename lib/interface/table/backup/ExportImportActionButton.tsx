import { IconButton, Menu, MenuItem, ListItemIcon } from "@mui/material";
import { GetApp, MoreVert } from "@mui/icons-material";
import {
  usePopupState,
  bindTrigger,
  bindMenu,
} from "material-ui-popup-state/hooks";
import { exportImportApplicationService } from "../../../application/ExportImportApplicationService";
import ImportButton from "../ImportButton";
import InvalidTimeLogFileError from "../../../domain/backup/InvalidTimeLogFileError";
import { ChangeEvent } from "react";
import { useSnackbar } from "notistack";
import * as Sentry from "@sentry/nextjs";

// A rejected file is the worker's to fix; everything else is reported.
function importFailureMessage(error: unknown): string {
  if (error instanceof InvalidTimeLogFileError) {
    return `Import failed! ${error.message}`;
  }
  Sentry.captureException(error);
  return "Import failed!";
}

export default function ExportImportActionButton() {
  const popupState = usePopupState({
    variant: "popover",
    popupId: "ExportImportActionButton",
  });

  const { enqueueSnackbar } = useSnackbar();

  async function handleExport() {
    try {
      await exportImportApplicationService.exportAllTimeLogs();
      popupState.close();
    } catch (error) {
      Sentry.captureException(error);
      enqueueSnackbar("Export failed!", { variant: "error" });
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    try {
      const file = event.target.files?.[0];
      if (!file) return;
      await exportImportApplicationService.importFile(file);
      enqueueSnackbar("Import was successful!", { variant: "success" });
      popupState.close();
    } catch (error) {
      enqueueSnackbar(importFailureMessage(error), { variant: "error" });
    }
  }

  return (
    <>
      <IconButton {...bindTrigger(popupState)} size="large">
        <MoreVert />
      </IconButton>
      <Menu {...bindMenu(popupState)}>
        <MenuItem onClick={handleExport}>
          <ListItemIcon>
            <GetApp fontSize="small" />
          </ListItemIcon>
          Export
        </MenuItem>
        <ImportButton onClick={handleImport} />
      </Menu>
    </>
  );
}
