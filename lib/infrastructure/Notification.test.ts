import { vi } from "vitest";
import {
  closeTimerNotification,
  showTimerNotificationIfGranted,
} from "./Notification";

const { requestPermission, showNotification, getNotifications } = vi.hoisted(
  () => ({
    requestPermission: vi.fn(),
    showNotification: vi.fn(),
    getNotifications: vi.fn(),
  })
);

describe("timer notification", () => {
  beforeEach(() => {
    vi.stubGlobal("Notification", { requestPermission });
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        getRegistration: async () => ({ showNotification, getNotifications }),
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  describe("showTimerNotificationIfGranted()", () => {
    it("shows the notification if the worker granted permission", async () => {
      requestPermission.mockResolvedValue("granted");

      await showTimerNotificationIfGranted("Timer is running", "Stop working!");

      expect(showNotification).toHaveBeenCalledWith(
        "Timer is running",
        expect.objectContaining({ body: "Stop working!", tag: "timer" })
      );
    });

    it.each(["denied", "default"])(
      "shows nothing if the permission is %s",
      async (permission) => {
        requestPermission.mockResolvedValue(permission);

        await showTimerNotificationIfGranted("Timer is running", "body");

        expect(showNotification).not.toHaveBeenCalled();
      }
    );
  });

  describe("closeTimerNotification()", () => {
    it("closes the shown timer notifications", async () => {
      const close = vi.fn();
      getNotifications.mockResolvedValue([{ close }]);

      await closeTimerNotification();

      expect(getNotifications).toHaveBeenCalledWith({ tag: "timer" });
      expect(close).toHaveBeenCalledTimes(1);
    });
  });
});
