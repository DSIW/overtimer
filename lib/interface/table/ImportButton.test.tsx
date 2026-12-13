import { MenuList } from "@mui/material";
import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import ImportButton from "./ImportButton";

describe("<ImportButton />", () => {
  it("opens the file chooser of its own input", () => {
    const { container } = render(
      <MenuList>
        <ImportButton onClick={() => undefined} />
      </MenuList>
    );
    const input = container.querySelector("input[type=file]") as HTMLElement;
    const click = vi.spyOn(input, "click");

    fireEvent.click(screen.getByRole("menuitem", { name: "Import" }));

    expect(click).toHaveBeenCalledTimes(1);
  });
});
