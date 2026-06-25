import { createTheme } from "@mui/material/styles";

export function createAppTheme(mode: "light" | "dark") {
  // Keep a single source of truth for visual tokens so future UI work
  // does not scatter colors and spacing rules across many components.
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: { main: isDark ? "#f5f5f4" : "#111111" },
      secondary: { main: isDark ? "#a3a3a3" : "#525252" },
      text: {
        primary: isDark ? "#f5f5f4" : "#171717",
        secondary: isDark ? "rgba(245, 245, 244, 0.66)" : "#737373"
      },
      divider: isDark ? "rgba(245, 245, 244, 0.12)" : "rgba(17, 17, 17, 0.1)",
      background: {
        default: isDark ? "#0a0a0a" : "#f4f4f5",
        paper: isDark ? "#171717" : "#ffffff"
      }
    },
    shape: {
      borderRadius: 3
    },
    typography: {
      fontFamily: '"Sora", "Space Grotesk", "Segoe UI", sans-serif',
      h4: { fontWeight: 700, letterSpacing: "-0.03em" },
      h5: { fontWeight: 700, letterSpacing: "-0.03em" },
      h6: { fontWeight: 700, letterSpacing: "-0.025em" },
      subtitle1: { fontWeight: 600 },
      overline: { fontSize: "0.72rem", letterSpacing: "0.12em", fontWeight: 700 },
      button: { letterSpacing: "-0.01em" }
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            border: isDark ? "1px solid rgba(245,245,244,0.12)" : "1px solid rgba(17,17,17,0.08)",
            boxShadow: isDark
              ? "0 22px 48px rgba(0, 0, 0, 0.42)"
              : "0 22px 50px rgba(17, 17, 17, 0.08)",
            backdropFilter: "blur(10px)"
          }
        }
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 4
          }
        }
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 3
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 3,
            fontWeight: 600
          }
        }
      }
    }
  });
}
