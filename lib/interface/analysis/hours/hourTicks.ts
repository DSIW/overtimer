const DAY_HOURS = 24;
const MAX_STEPS = 5;

/**
 * Evenly spaced whole hours (in minutes since midnight) covering all ranges
 * with at least one hour of room, as far as the day allows.
 */
export function hourTicks(ranges: [number, number][]): number[] {
  if (ranges.length === 0) return [];

  const starts = ranges.map(([start]) => start);
  const ends = ranges.map(([, end]) => end);
  const first = Math.max(0, Math.floor(Math.min(...starts) / 60) - 1);
  const last = Math.min(DAY_HOURS, Math.ceil(Math.max(...ends) / 60) + 1);

  const step = Math.ceil((last - first) / MAX_STEPS);
  const steps = Math.ceil((last - first) / step);
  // Extending to a full step must not leave the day.
  const from = Math.min(first, DAY_HOURS - steps * step);

  return Array.from(
    { length: steps + 1 },
    (_, i) => Math.max(0, from + i * step) * 60
  );
}
