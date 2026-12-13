import { renderHook } from "@testing-library/react";
import { vi } from "vitest";
import useTimerNotification from "./useTimerNotification";
import {
  closeTimerNotification,
  requestNotificationPermission,
  showTimerNotificationIfGranted,
} from "../../infrastructure/Notification";

vi.mock("../../infrastructure/Notification", () => ({
  closeTimerNotification: vi.fn(),
  requestNotificationPermission: vi.fn(),
  showTimerNotificationIfGranted: vi.fn(),
}));

describe("useTimerNotification()", () => {
  beforeEach(() => {
    vi.mocked(closeTimerNotification).mockResolvedValue(undefined);
    vi.mocked(showTimerNotificationIfGranted).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("asks for notification permission when the dashboard opens", () => {
    renderHook(() => useTimerNotification(false, "body"));

    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
  });

  it("shows the timer notification once a time log becomes running", () => {
    const { rerender } = renderHook(
      ({ isRunning }) =>
        useTimerNotification(isRunning, "less than 8 h remaining"),
      { initialProps: { isRunning: false } }
    );
    expect(showTimerNotificationIfGranted).not.toHaveBeenCalled();

    rerender({ isRunning: true });

    expect(showTimerNotificationIfGranted).toHaveBeenCalledWith(
      "Timer is running",
      "less than 8 h remaining"
    );
  });

  it("closes the timer notification once the running time log is stopped", () => {
    const { rerender } = renderHook(
      ({ isRunning }) => useTimerNotification(isRunning, "body"),
      { initialProps: { isRunning: true } }
    );
    expect(closeTimerNotification).not.toHaveBeenCalled();

    rerender({ isRunning: false });

    expect(closeTimerNotification).toHaveBeenCalledTimes(1);
  });
});
