import { Box, useTheme } from "@mui/material";
import type { PropsWithChildren } from "react";

export function AppShell({ children }: PropsWithChildren) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  return (
    <Box
      sx={{
        // The shell owns the overall mood. Keep it matte and neutral so the UI
        // reads black/white/grey instead of tinted or decorative.
        minHeight: "100vh",
        position: "relative",
        overflow: "hidden",
        background: isDark
          ? "linear-gradient(180deg, #101010 0%, #0a0a0a 100%)"
          : "linear-gradient(180deg, #fafafa 0%, #f4f4f5 100%)",
        p: { xs: 1.5, md: 2.5 },
        "&::selection": {
          background: isDark ? "rgba(245,245,244,0.22)" : "rgba(17,17,17,0.12)"
        },
        "& .meshdrop-grid-overlay": {
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: isDark ? 0.08 : 0.18,
          backgroundImage: isDark
            ? "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)"
            : "linear-gradient(rgba(17,17,17,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(17,17,17,0.04) 1px, transparent 1px)",
          backgroundSize: "28px 28px"
        }
      }}
    >
      <Box className="meshdrop-grid-overlay" />
      <Box sx={{ position: "relative", zIndex: 1 }}>{children}</Box>
    </Box>
  );
}
