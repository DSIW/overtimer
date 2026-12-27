import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import TimeLogStatistics from "../../domain/accounting/TimeLogStatistics";
import TimeLog from "../../domain/tracking/TimeLog";
import TimeLogSummary from "./TimeLogSummary";

function doneTimeLog(start: string, end: string): TimeLog {
  return new TimeLog({ startTime: new Date(start), endTime: new Date(end) });
}

describe("<TimeLogSummary />", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T18:00:00"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("reuses both totals until the logs change or a new day starts", () => {
    const weekly = vi.spyOn(TimeLogStatistics.prototype, "getWeeklyOvertimeMs");
    const total = vi.spyOn(TimeLogStatistics.prototype, "getTotalOvertimeMs");
    const timeLogs = [
      doneTimeLog("2026-10-28T08:00:00", "2026-10-28T15:00:00"),
    ];
    const { rerender } = render(<TimeLogSummary timeLogs={timeLogs} />);

    vi.setSystemTime(new Date("2026-10-28T23:59:59"));
    rerender(<TimeLogSummary timeLogs={timeLogs} />);
    expect(weekly).toHaveBeenCalledTimes(1);
    expect(total).toHaveBeenCalledTimes(1);
    expect(screen.getByText("0 s")).toBeInTheDocument();

    vi.setSystemTime(new Date("2026-10-29T00:00:00"));
    rerender(<TimeLogSummary timeLogs={timeLogs} />);
    expect(screen.getAllByText("-1 h")).toHaveLength(2);

    rerender(<TimeLogSummary timeLogs={[]} />);
    expect(screen.queryByText("week overtime")).toBeNull();
    expect(screen.getByText("0 s")).toBeInTheDocument();
  });

  it("resets weekly overtime on Monday and keeps the total", () => {
    const timeLogs = [
      doneTimeLog("2026-10-28T08:00:00", "2026-10-28T17:00:00"),
    ];
    vi.setSystemTime(new Date("2026-11-01T23:59:59"));
    const { rerender } = render(<TimeLogSummary timeLogs={timeLogs} />);
    expect(screen.getAllByText("1 h")).toHaveLength(2);

    vi.setSystemTime(new Date("2026-11-02T00:00:00"));
    rerender(<TimeLogSummary timeLogs={timeLogs} />);
    expect(screen.queryByText("week overtime")).toBeNull();
    expect(screen.getByText("1 h")).toBeInTheDocument();
  });

  it("shows week overtime although total overtime is zero", () => {
    // last week: 7h (-1h), today: 9h (+1h) => total 0, this week +1h
    const timeLogs = [
      doneTimeLog("2026-10-20T08:00:00", "2026-10-20T15:00:00"),
      doneTimeLog("2026-10-28T08:00:00", "2026-10-28T17:00:00"),
    ];

    render(<TimeLogSummary timeLogs={timeLogs} />);

    expect(screen.getByText("week overtime")).toBeInTheDocument();
  });

  it("hides week overtime if there is none this week", () => {
    const timeLogs = [
      doneTimeLog("2026-10-20T08:00:00", "2026-10-20T17:00:00"),
    ];

    render(<TimeLogSummary timeLogs={timeLogs} />);

    expect(screen.queryByText("week overtime")).toBeNull();
  });
});
