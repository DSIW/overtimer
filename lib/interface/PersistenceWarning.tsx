import { Button } from "@mui/material";
import { AlertTitle } from "@mui/material";
import Alert from "@mui/material/Alert";
import React from "react";
import { useEffect } from "react";
import { useState } from "react";
import TimeLog from "../domain/tracking/TimeLog";
import { useSnackbar } from "notistack";
import {
  isPersisted,
  requestPersistence,
} from "../application/StoragePersistence";

interface Props {
  timeLogs: TimeLog[];
}

const WARNING_MESSAGE =
  "Time logs can be deleted in the future. Make backups on a regular basis e.g. every day.";

export default function PersistenceWarning({ timeLogs }: Props) {
  const [persisted, setPersisted] = useState<boolean | undefined>();

  const { enqueueSnackbar } = useSnackbar();

  useEffect(() => {
    async function fetch() {
      setPersisted(await isPersisted());
    }

    fetch();
  }, [timeLogs]);

  async function handleTrial() {
    const isPersisted = await requestPersistence();
    setPersisted(isPersisted);
    if (!isPersisted) {
      enqueueSnackbar("Still no permission! Please go to your site settings.", {
        variant: "error",
      });
    }
  }

  if (timeLogs.length <= 0 || persisted !== false) {
    return null;
  }

  return (
    <div style={{ width: "100%", marginBottom: "2rem" }}>
      <Alert
        severity="warning"
        action={
          <Button color="inherit" size="small" onClick={handleTrial}>
            TRY AGAIN
          </Button>
        }
      >
        <AlertTitle>Persistence not allowed!</AlertTitle>
        {WARNING_MESSAGE}
      </Alert>
    </div>
  );
}
