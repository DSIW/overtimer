import { Card, CardContent, Typography } from "@mui/material";
import { ChevronRight } from "@mui/icons-material";
import { ReactNode } from "react";
import Link from "next/link";

interface Props {
  title: ReactNode;
  children: ReactNode;
  href?: string;
}

export default function StatisticsCard({ title, children, href }: Props) {
  const content = (
    <CardContent
      sx={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      <Typography
        variant="body2"
        color="textSecondary"
        gutterBottom
        sx={{
          textTransform: "uppercase",
          display: "flex",
          alignItems: "center",
        }}
      >
        {title}
        {href && <ChevronRight fontSize="small" />}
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
  );

  return (
    <Card>
      {href ? (
        <Link
          href={href}
          style={{
            display: "block",
            height: "100%",
            textDecoration: "none",
            color: "inherit",
          }}
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </Card>
  );
}
