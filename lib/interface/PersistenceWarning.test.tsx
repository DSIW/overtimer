import { act, fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import TimeLog from "../domain/tracking/TimeLog";
import PersistenceWarning from "./PersistenceWarning";
import {
  isPersisted,
  requestPersistence,
} from "../infrastructure/PersistencePermission";

const { enqueueSnackbar } = vi.hoisted(() => ({ enqueueSnackbar: vi.fn() }));

vi.mock("notistack", () => ({
  useSnackbar: () => ({ enqueueSnackbar }),
}));
vi.mock("../infrastructure/PersistencePermission", () => ({
  isPersisted: vi.fn(),
  requestPersistence: vi.fn(),
}));

const timeLogs = [new TimeLog({ startTime: new Date() })];

describe("<PersistenceWarning />", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("is hidden until the persistence check has finished", () => {
    vi.mocked(isPersisted).mockReturnValue(new Promise(() => undefined));

    render(<PersistenceWarning timeLogs={timeLogs} />);

    expect(screen.queryByText("Persistence not allowed!")).toBeNull();
  });

  it("is shown while storage is not persistent", async () => {
    vi.mocked(isPersisted).mockResolvedValue(false);

    render(<PersistenceWarning timeLogs={timeLogs} />);

    expect(
      await screen.findByText("Persistence not allowed!")
    ).toBeInTheDocument();
  });

  it("disappears after a successful retry", async () => {
    vi.mocked(isPersisted).mockResolvedValue(false);
    vi.mocked(requestPersistence).mockResolvedValue(true);

    render(<PersistenceWarning timeLogs={timeLogs} />);
    fireEvent.click(await screen.findByText("TRY AGAIN"));

    await vi.waitFor(() =>
      expect(screen.queryByText("Persistence not allowed!")).toBeNull()
    );
  });

  it("is hidden while storage is persistent", async () => {
    vi.mocked(isPersisted).mockResolvedValue(true);

    render(<PersistenceWarning timeLogs={timeLogs} />);

    // let the persistence check settle
    await act(async () => undefined);
    expect(screen.queryByText("Persistence not allowed!")).toBeNull();
    expect(screen.queryByText("TRY AGAIN")).toBeNull();
  });

  it("is hidden while no time log is shown", async () => {
    vi.mocked(isPersisted).mockResolvedValue(false);

    render(<PersistenceWarning timeLogs={[]} />);

    // let the persistence check settle
    await act(async () => undefined);
    expect(screen.queryByText("Persistence not allowed!")).toBeNull();
  });

  it("advises making regular backups", async () => {
    vi.mocked(isPersisted).mockResolvedValue(false);

    render(<PersistenceWarning timeLogs={timeLogs} />);

    expect(
      await screen.findByText(/Make backups on a regular basis/)
    ).toBeInTheDocument();
  });

  it("asks the browser again for persistent storage on retry", async () => {
    vi.mocked(isPersisted).mockResolvedValue(false);
    vi.mocked(requestPersistence).mockResolvedValue(false);

    render(<PersistenceWarning timeLogs={timeLogs} />);
    fireEvent.click(await screen.findByText("TRY AGAIN"));

    await vi.waitFor(() => expect(requestPersistence).toHaveBeenCalledTimes(1));
  });

  it("stays and points to the site settings if the browser still refuses", async () => {
    vi.mocked(isPersisted).mockResolvedValue(false);
    vi.mocked(requestPersistence).mockResolvedValue(false);

    render(<PersistenceWarning timeLogs={timeLogs} />);
    fireEvent.click(await screen.findByText("TRY AGAIN"));

    await vi.waitFor(() =>
      expect(enqueueSnackbar).toHaveBeenCalledWith(
        expect.stringMatching(/site settings/),
        { variant: "error" }
      )
    );
    expect(screen.getByText("Persistence not allowed!")).toBeInTheDocument();
  });
});
