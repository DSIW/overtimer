import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import * as Sentry from "@sentry/nextjs";
import InvalidTimeLogFileError from "../../../domain/backup/InvalidTimeLogFileError";
import { exportImportApplicationService } from "../../../application/ExportImportApplicationService";
import ExportImportActionButton from "./ExportImportActionButton";

const { enqueueSnackbar } = vi.hoisted(() => ({ enqueueSnackbar: vi.fn() }));

vi.mock("notistack", () => ({ useSnackbar: () => ({ enqueueSnackbar }) }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("../../../application/ExportImportApplicationService", () => ({
  exportImportApplicationService: { importFile: vi.fn() },
}));

function importFailingWith(error: Error) {
  vi.mocked(exportImportApplicationService.importFile).mockRejectedValue(error);
  render(<ExportImportActionButton />);
  fireEvent.click(screen.getByRole("button"));
  // the menu is rendered in a portal
  const input = document.querySelector('input[type="file"]')!;
  fireEvent.change(input, { target: { files: [new File([], "b.json")] } });
  return vi.waitFor(() => expect(enqueueSnackbar).toHaveBeenCalled());
}

describe("<ExportImportActionButton /> import failures", () => {
  afterEach(() => vi.clearAllMocks());

  it("says why a file was rejected, without reporting it", async () => {
    await importFailingWith(new InvalidTimeLogFileError("Entry 2 is invalid."));

    expect(enqueueSnackbar).toHaveBeenCalledWith(
      "Import failed! Entry 2 is invalid.",
      { variant: "error" }
    );
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("reports any other failure", async () => {
    const error = new Error("database closed");

    await importFailingWith(error);

    expect(enqueueSnackbar).toHaveBeenCalledWith("Import failed!", {
      variant: "error",
    });
    expect(Sentry.captureException).toHaveBeenCalledWith(error);
  });
});
