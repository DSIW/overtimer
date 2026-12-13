import { MenuItem, ListItemIcon } from "@mui/material";
import { Publish } from "@mui/icons-material";
import { useRef } from "react";
import ChangeEvent from "../form/ChangeEvent";

interface Props {
  onClick: (event: ChangeEvent) => void;
}

export default function ImportButton({ onClick }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleClick() {
    inputRef.current?.click();
  }

  return (
    <>
      <MenuItem onClick={handleClick}>
        <ListItemIcon>
          <Publish fontSize="small" />
        </ListItemIcon>
        Import
      </MenuItem>
      <input
        ref={inputRef}
        type="file"
        accept="application/json"
        style={{ display: "none" }}
        onChange={onClick}
      />
    </>
  );
}
