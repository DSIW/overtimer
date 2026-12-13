import { Box, Chip } from "@mui/material";
import SportsScoreIcon from "@mui/icons-material/SportsScore";
import { format } from "date-fns";
import { TIME_FORMAT } from "../../domain/shared/date-formats";

interface Props {
  endTime: Date;
}

export default function ForecastIndicator({ endTime }: Props) {
  const formatted = format(endTime, TIME_FORMAT);

  return (
    <Chip
      size="small"
      icon={<SportsScoreIcon />}
      aria-label={`forecast end time ${formatted}`}
      label={
        <Box component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>
          {formatted}
        </Box>
      }
      sx={{
        mt: "1.5rem",
        color: "primary.main",
        bgcolor: "action.hover",
        "& .MuiChip-icon": { color: "primary.main" },
        "@keyframes forecast-fade-in": {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        animation: "forecast-fade-in 0.4s ease-out",
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      }}
    />
  );
}
