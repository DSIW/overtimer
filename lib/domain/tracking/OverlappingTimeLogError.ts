/** A change would make two time logs overlap. The message is meant to be shown. */
export default class OverlappingTimeLogError extends Error {
  name = "OverlappingTimeLogError";

  constructor() {
    super("This overlaps another time log.");
  }
}
