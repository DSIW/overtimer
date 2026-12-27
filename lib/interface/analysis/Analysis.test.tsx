import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import TimeLog from "../../domain/tracking/TimeLog";
import { HOUR } from "../../domain/shared/time-units";
import Analysis from "./Analysis";
import YearFilter from "./filter/YearFilter";

const { ratioDiagram, weekdayDiagram, overtimeDiagram } = vi.hoisted(() => ({
  ratioDiagram: vi.fn(),
  weekdayDiagram: vi.fn(),
  overtimeDiagram: vi.fn(),
}));

// Chart rendering is out of scope; capture the data handed to each chart.
vi.mock("./days/OvertimeRatioDiagram", () => ({
  default: (props: object) => {
    ratioDiagram(props);
    return null;
  },
}));
vi.mock("./weekday/WeekdayDiagram", () => ({
  default: (props: object) => {
    weekdayDiagram(props);
    return null;
  },
}));
vi.mock("./history/OvertimeDiagram", () => ({
  default: (props: object) => {
    overtimeDiagram(props);
    return null;
  },
}));

function done(start: string, end: string): TimeLog {
  return new TimeLog({ startTime: new Date(start), endTime: new Date(end) });
}

function running(start: string): TimeLog {
  return new TimeLog({ startTime: new Date(start) });
}

function lastData<T>(diagram: ReturnType<typeof vi.fn>): T {
  return (diagram.mock.calls.at(-1)![0] as { data: T }).data;
}

function statistic(title: string): HTMLElement {
  return screen.getByText(title).nextElementSibling as HTMLElement;
}

describe("<Analysis /> (AnalysisPage)", () => {
  // now: Wed, 2026-10-28 18:00
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-28T18:00:00"));
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  // Mon +1h, Tue -2h, today (Wed) 7h so far, Sun running only
  const timeLogs = [
    running("2026-10-25T08:00:00"),
    done("2026-10-26T08:00:00", "2026-10-26T17:00:00"),
    done("2026-10-27T08:00:00", "2026-10-27T14:00:00"),
    done("2026-10-28T08:00:00", "2026-10-28T15:00:00"),
  ];

  it("totals the overtime of past days fully and ignores today's undertime", () => {
    render(<Analysis timeLogs={timeLogs} />);

    expect(statistic("total overtime")).toHaveTextContent("-1 h");
  });

  it("reuses the selected year's analysis until the day or logs change", () => {
    const page = (logs: TimeLog[]) => (
      <YearFilter timeLogs={logs}>
        {(filtered) => <Analysis timeLogs={filtered} />}
      </YearFilter>
    );
    const { rerender } = render(page(timeLogs));
    const history = lastData(overtimeDiagram);

    vi.setSystemTime(new Date("2026-10-28T23:59:59"));
    rerender(page(timeLogs));
    expect(lastData(overtimeDiagram)).toBe(history);

    vi.setSystemTime(new Date("2026-10-29T00:00:00"));
    rerender(page(timeLogs));
    expect(statistic("total overtime")).toHaveTextContent("-2 h");

    rerender(page([]));
    expect(statistic("total overtime")).toHaveTextContent("0 s");
  });

  it("counts today's overtime once today exceeds the daily target", () => {
    render(
      <Analysis
        timeLogs={[
          done("2026-10-27T08:00:00", "2026-10-27T17:00:00"),
          done("2026-10-28T07:00:00", "2026-10-28T17:00:00"),
        ]}
      />
    );

    expect(statistic("total overtime")).toHaveTextContent("3 h");
  });

  it("counts only days with a done time log as worked days", () => {
    render(<Analysis timeLogs={timeLogs} />);

    expect(statistic("days worked")).toHaveTextContent("3");
  });

  it("counts workdays with and without overtime, leaving out running-only days", () => {
    render(<Analysis timeLogs={timeLogs} />);

    expect(lastData(ratioDiagram)).toEqual([
      { name: "With overtime", count: 1 },
      { name: "Without overtime", count: 2 },
    ]);
  });

  it("leaves a running-only day out of the weekday statistics", () => {
    render(<Analysis timeLogs={timeLogs} />);

    const weekdays = lastData<{ weekday: string }[]>(weekdayDiagram).map(
      (entry) => entry.weekday
    );
    expect(weekdays).toEqual(["Monday", "Tuesday", "Wednesday"]);
  });

  it("sums the signed over/undertime of past worked days into the history", () => {
    render(<Analysis timeLogs={timeLogs} />);

    const history =
      lastData<{ overtime: number; cumulated: number }[]>(overtimeDiagram);
    const total = history.reduce((sum, entry) => sum + entry.overtime, 0);
    // Mon +1h, Tue -2h; today is unfinished and the Sunday only running
    expect(total).toEqual(-1 * HOUR);
    expect(history.at(-1)!.cumulated).toEqual(-1 * HOUR);
  });

  it("shows zero totals and no days without time logs", () => {
    render(<Analysis timeLogs={[]} />);

    expect(statistic("total overtime")).toHaveTextContent("0 s");
    expect(statistic("days worked")).toHaveTextContent("0");
  });
});
