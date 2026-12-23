import { useState } from "react";
import TimeLog from "../../domain/tracking/TimeLog";
import OverlappingTimeLogError from "../../domain/tracking/OverlappingTimeLogError";
import { timeLogApplicationService } from "../../application/TimeLogApplicationService";

/** Saves a time log and keeps the reason if it was refused. */
export default function useSaveTimeLog() {
  const [refusal, setRefusal] = useState<string>();

  /** Returns whether the time log was saved. */
  async function save(timeLog: TimeLog): Promise<boolean> {
    try {
      await timeLogApplicationService.update(timeLog);
      return true;
    } catch (error) {
      if (!(error instanceof OverlappingTimeLogError)) {
        throw error;
      }
      setRefusal(error.message);
      return false;
    }
  }

  return { refusal, save, clearRefusal: () => setRefusal(undefined) };
}
