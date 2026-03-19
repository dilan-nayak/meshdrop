import { Box, useTheme } from "@mui/material";
import type { PropsWithChildren } from "react";

export function AppShell({ children }: PropsWithChildren) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  return (
    <Box
      sx={{
        // Full-page background and glow effects shared by the whole app.
        minHeight: "100vh",
        position: "relative",
        overflow: "hidden",
        background: isDark
          ? "radial-gradient(circle at 10% 0%, #1c2d5a 0%, #090d17 48%, #060911 100%)"
          : "linear-gradient(125deg, #e9eeff 0%, #f9f3ff 38%, #e6fff8 100%)",
        p: { xs: 1.5, md: 2.5 },
        "&::before, &::after": {
          content: '""',
          position: "absolute",
          borderRadius: "50%",
          filter: "blur(70px)",
          opacity: isDark ? 0.32 : 0.45,
          animation: "floatGlow 8s ease-in-out infinite"
        },
        "&::before": {
          width: 260,
          height: 260,
          top: -60,
          right: -40,
          background: isDark ? "#6b7dff" : "#5f6bff"
        },
        "&::after": {
          width: 220,
          height: 220,
          left: -30,
          bottom: -30,
          background: isDark ? "#26ddbd" : "#2ed9b7",
          animationDelay: "1.6s"
        },
        "@keyframes floatGlow": {
          "0%, 100%": { transform: "translateY(0px) scale(1)" },
          "50%": { transform: "translateY(-14px) scale(1.04)" }
        }
      }}
    >
      <Box sx={{ position: "relative", zIndex: 1 }}>{children}</Box>
    </Box>
  );
}
