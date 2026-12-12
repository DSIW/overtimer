import { Card, CardContent, Typography } from "@mui/material";
import { ReactNode } from "react";

interface Props {
  title: ReactNode;
  children: ReactNode;
}

export default function StatisticsTile({ title, children }: Props) {
  return (
    <Card>
      <CardContent
        sx={{ height: "100%", display: "flex", flexDirection: "column" }}
      >
        <Typography
          variant="body2"
          color="textSecondary"
          gutterBottom
          sx={{ textTransform: "uppercase" }}
        >
          {title}
        </Typography>
        <Typography
          component="p"
          color="primary"
          sx={{
            mt: "auto",
            fontSize: "1.3rem",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {children}
        </Typography>
      </CardContent>
    </Card>
  );
}
