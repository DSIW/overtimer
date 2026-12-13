import { fireEvent, render, screen } from "@testing-library/react";
import { set } from "date-fns";
import { vi } from "vitest";
import TimeLog from "../../domain/tracking/TimeLog";
import OverlappingTimeLogError from "../../domain/tracking/OverlappingTimeLogError";
import FormDialog from "./FormDialog";
import { timeLogApplicationService } from "../../application/TimeLogApplicationService";

vi.mock("../../application/TimeLogApplicationService", () => ({
  timeLogApplicationService: { update: vi.fn() },
}));

function doneTimeLog(): TimeLog {
  const at = (hours: number) =>
    set(new Date(), { hours, minutes: 0, seconds: 0, milliseconds: 0 });
  return new TimeLog({ startTime: at(8), endTime: at(12) });
}

describe("<FormDialog />", () => {
  it("does not save while the form shows an error", () => {
    render(<FormDialog open timeLog={doneTimeLog()} />);

    fireEvent.change(screen.getByLabelText("Start"), {
      target: { value: "09:00" },
    });
    fireEvent.change(screen.getByLabelText("End"), {
      target: { value: "08:00" },
    });

    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(timeLogApplicationService.update).not.toHaveBeenCalled();
  });
});

describe("<FormDialog /> with a fixed now", () => {
  // now: Wed, 2026-10-28 10:00
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T10:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("saves the edited start and end of a done time log", () => {
    const timeLog = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-27T08:00:00"),
      endTime: new Date("2026-10-27T12:00:00"),
    });
    render(<FormDialog open timeLog={timeLog} />);

    fireEvent.change(screen.getByLabelText("Start"), {
      target: { value: "09:00" },
    });
    fireEvent.change(screen.getByLabelText("End"), {
      target: { value: "13:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(timeLogApplicationService.update).toHaveBeenCalledTimes(1);
    const saved = vi.mocked(timeLogApplicationService.update).mock.calls[0][0];
    expect(saved.id).toBe(1);
    expect(saved.startTime).toEqual(new Date("2026-10-27T09:00:00"));
    expect(saved.endTime).toEqual(new Date("2026-10-27T13:30:00"));
  });

  it("offers only the start for a running time log", () => {
    const timeLog = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-28T09:00:00"),
    });
    render(<FormDialog open timeLog={timeLog} />);

    expect(screen.getByLabelText("Start")).toBeInTheDocument();
    expect(screen.queryByLabelText("End")).toBeNull();
  });

  it("starts the timer with an earlier start time today", () => {
    // "Start with time": the log was started now, the dialog back-dates it
    const timeLog = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-28T10:00:00"),
    });
    render(<FormDialog open timeLog={timeLog} />);

    fireEvent.change(screen.getByLabelText("Start"), {
      target: { value: "08:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(timeLogApplicationService.update).toHaveBeenCalledTimes(1);
    const saved = vi.mocked(timeLogApplicationService.update).mock.calls[0][0];
    expect(saved.startTime).toEqual(new Date("2026-10-28T08:30:00"));
    expect(saved.isRunning()).toBe(true);
  });

  it("does not start the timer with a start time in the future", () => {
    const timeLog = new TimeLog({
      id: 1,
      startTime: new Date("2026-10-28T10:00:00"),
    });
    render(<FormDialog open timeLog={timeLog} />);

    fireEvent.change(screen.getByLabelText("Start"), {
      target: { value: "11:00" },
    });

    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(timeLogApplicationService.update).not.toHaveBeenCalled();
  });
});

describe("<FormDialog /> with a changed time log", () => {
  it("saves the new time log, not the edits of the previous one", () => {
    const timeLog = (start: string, end: string) =>
      new TimeLog({
        id: 1,
        startTime: new Date(`2026-10-27T${start}`),
        endTime: new Date(`2026-10-27T${end}`),
      });
    const { rerender } = render(
      <FormDialog open timeLog={timeLog("08:00:00", "12:00:00")} />
    );
    fireEvent.change(screen.getByLabelText("Start"), {
      target: { value: "09:00" },
    });

    rerender(<FormDialog open timeLog={timeLog("10:00:00", "14:00:00")} />);

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const saved = vi.mocked(timeLogApplicationService.update).mock.calls[0][0];
    expect(saved.startTime).toEqual(new Date("2026-10-27T10:00:00"));
    expect(saved.endTime).toEqual(new Date("2026-10-27T14:00:00"));
  });
});

describe("<FormDialog /> saving an overlap", () => {
  it("says why it was not saved and stays open", async () => {
    vi.mocked(timeLogApplicationService.update).mockRejectedValueOnce(
      new OverlappingTimeLogError()
    );
    const onClose = vi.fn();
    render(<FormDialog open timeLog={doneTimeLog()} onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This overlaps another time log."
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
