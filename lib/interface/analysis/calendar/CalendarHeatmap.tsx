import React, { ReactElement, useEffect, useRef } from "react";
import { useTheme } from "@mui/material";
import {
  CalendarDayDto,
  CalendarYearDto,
  intensityOf,
} from "../../../domain/insights/CalendarHeatmapDataFactory";
import { MIN } from "../../../domain/shared/time-units";

interface Props {
  data: CalendarYearDto[];
  width?: number;
}

type Rgb = [number, number, number];

const CELL = 14;
const GAP = 3;
const LEFT = 30;
const TOP = 18;
const WEEKDAY_LABELS: Record<number, string> = { 0: "Mon", 2: "Wed", 4: "Fri" };

// Undertime: blue, overtime: orange. Mixed with the neutral colour by intensity.
const UNDER_RGB: Rgb = [25, 118, 210];
const OVER_RGB: Rgb = [230, 81, 0];

function colorOf(overAndUndertimeMs: number, neutral: Rgb): string {
  const intensity = intensityOf(overAndUndertimeMs);
  const target = intensity < 0 ? UNDER_RGB : OVER_RGB;
  const amount = Math.abs(intensity);
  const [r, g, b] = neutral.map((n, i) =>
    Math.round(n + (target[i] - n) * amount)
  );
  return `rgb(${r}, ${g}, ${b})`;
}

function formatHours(ms: number): string {
  const sign = ms < 0 ? "-" : "";
  const minutes = Math.round(Math.abs(ms) / MIN);
  const mm = String(minutes % 60).padStart(2, "0");
  return `${sign}${Math.floor(minutes / 60)}:${mm} h`;
}

function describeDay(day: CalendarDayDto): string {
  if (day.workedMs === undefined || day.overAndUndertimeMs === undefined) {
    return `${day.date}: no time logs`;
  }
  const diff = day.overAndUndertimeMs;
  const sign = diff > 0 ? "+" : "";
  return `${day.date}: ${formatHours(day.workedMs)} worked (${sign}${formatHours(diff)})`;
}

export default function CalendarHeatmap({ data, width }: Props): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const lastWorkedWeek = data[0]?.weeks.reduce(
    (last, week, index) =>
      week.some((day) => day?.workedMs !== undefined) ? index : last,
    0
  );

  // Open at the latest worked week, which would be out of view on narrow screens.
  useEffect(() => {
    const element = scroller.current;
    if (!element || lastWorkedWeek === undefined) return;
    element.scrollLeft =
      LEFT + (lastWorkedWeek + 1) * (CELL + GAP) - element.clientWidth;
  }, [lastWorkedWeek, width]);

  const theme = useTheme();
  const neutral: Rgb =
    theme.palette.mode === "dark" ? [97, 97, 97] : [224, 224, 224];
  const textColor = theme.palette.text.secondary;
  const outline = theme.palette.divider;

  return (
    // The wide grid scrolls in its card instead of widening the page.
    <div ref={scroller} style={{ overflowX: "auto", contain: "inline-size" }}>
      {data.map(({ year, weeks, months }) => (
        <div key={year} style={{ marginBottom: "1rem" }}>
          <svg
            role="group"
            aria-label={`Calendar ${year}`}
            width={LEFT + weeks.length * (CELL + GAP)}
            height={TOP + 7 * (CELL + GAP)}
          >
            <text x={0} y={10} fontSize={11} fill={textColor}>
              {year}
            </text>
            {months.map((month) => (
              <text
                key={month.label}
                x={LEFT + month.week * (CELL + GAP)}
                y={10}
                fontSize={11}
                fill={textColor}
              >
                {month.label}
              </text>
            ))}
            {Object.entries(WEEKDAY_LABELS).map(([row, label]) => (
              <text
                key={label}
                x={0}
                y={TOP + Number(row) * (CELL + GAP) + CELL - 3}
                fontSize={10}
                fill={textColor}
              >
                {label}
              </text>
            ))}
            {weeks.map((week, weekIndex) =>
              week.map((day, row) => {
                if (!day) return null;
                const empty = day.overAndUndertimeMs === undefined;
                return (
                  <rect
                    key={day.date}
                    role="img"
                    aria-label={describeDay(day)}
                    x={LEFT + weekIndex * (CELL + GAP)}
                    y={TOP + row * (CELL + GAP)}
                    width={CELL}
                    height={CELL}
                    rx={2}
                    fill={
                      empty ? "none" : colorOf(day.overAndUndertimeMs!, neutral)
                    }
                    stroke={empty ? outline : "none"}
                  >
                    <title>{describeDay(day)}</title>
                  </rect>
                );
              })
            )}
          </svg>
        </div>
      ))}
    </div>
  );
}
