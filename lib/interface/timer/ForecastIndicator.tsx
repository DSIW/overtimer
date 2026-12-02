import { Box } from "@mui/material";
import SportsScoreIcon from "@mui/icons-material/SportsScore";
import { format } from "date-fns";

interface Props {
  endTime: Date;
}

export default function ForecastIndicator({ endTime }: Props) {
  return (
    <Box
      aria-label="forecast end time"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.5,
        fontSize: "0.8em",
        color: "text.secondary",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <SportsScoreIcon fontSize="inherit" aria-hidden />
      {format(endTime, "HH:mm")}
    </Box>
  );
}
