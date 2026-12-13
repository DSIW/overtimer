import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import OpenTimeLogsWarning from "./OpenTimeLogsWarning";
import { useOpenTimeLogsBeforeToday } from "./hooks/useOpenTimeLogsBeforeToday";
import { timerApplicationService } from "../application/TimerApplicationService";

vi.mock("./hooks/useOpenTimeLogsBeforeToday", () => ({
  useOpenTimeLogsBeforeToday: vi.fn(),
}));
vi.mock("../application/TimerApplicationService", () => ({
  timerApplicationService: { closeOpenTimeLogsBeforeToday: vi.fn() },
}));

const openLog = (day: string) =>
  new TimeLog({ id: 1, startTime: new Date(`${day}T08:00:00`) });

describe("<OpenTimeLogsWarning />", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("is hidden without open time logs from earlier days", () => {
    vi.mocked(useOpenTimeLogsBeforeToday).mockReturnValue([]);

    const { container } = render(<OpenTimeLogsWarning />);

    expect(container).toBeEmptyDOMElement();
  });

  it("names a single open time log", () => {
    vi.mocked(useOpenTimeLogsBeforeToday).mockReturnValue([
      openLog("2026-10-27"),
    ]);

    render(<OpenTimeLogsWarning />);

    expect(
      screen.getByText("A time log from an earlier day is still running")
    ).toBeInTheDocument();
  });

  it("counts several open time logs and closes them on request", () => {
    vi.mocked(useOpenTimeLogsBeforeToday).mockReturnValue([
      openLog("2026-10-27"),
      openLog("2026-10-20"),
    ]);

    render(<OpenTimeLogsWarning />);
    fireEvent.click(screen.getByRole("button", { name: "CLOSE" }));

    expect(
      screen.getByText("2 time logs from earlier days are still running")
    ).toBeInTheDocument();
    expect(
      timerApplicationService.closeOpenTimeLogsBeforeToday
    ).toHaveBeenCalledTimes(1);
  });
});
