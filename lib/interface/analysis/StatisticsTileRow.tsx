import React from "react";
import { Box } from "@mui/material";
import Children from "../layout/Children";

// Two columns on phones, four from tablet width on. A row that does not fill
// its columns stretches its last tile, two tiles share the width equally.
export default function StatisticsTileRow({ children }: Children) {
  return (
    <Box
      sx={{
        display: "grid",
        width: "100%",
        gap: 2,
        my: 1,
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: "repeat(4, minmax(0, 1fr))",
        },
        "& > :last-of-type:nth-of-type(odd)": {
          gridColumn: { xs: "span 2", sm: "auto" },
        },
        "& > :last-of-type:nth-of-type(3)": { gridColumn: "span 2" },
        "& > :first-of-type:nth-last-of-type(2), & > :first-of-type:nth-last-of-type(2) ~ *":
          { gridColumn: { sm: "span 2" } },
        "& > :only-of-type": { gridColumn: "1 / -1" },
      }}
    >
      {children}
    </Box>
  );
}
