import React from "react";
import { Typography } from "@mui/material";
import Children from "../layout/Children";

export default function SectionHeading({ children }: Children) {
  return (
    <Typography
      variant="h6"
      component="h2"
      sx={{ width: "100%", mt: 3, mb: 0 }}
    >
      {children}
    </Typography>
  );
}
