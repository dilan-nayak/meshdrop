import { createTheme } from "@mui/material/styles";

export function createAppTheme(mode: "light" | "dark") {
  // Shared visual tokens for both themes.
  const isDark = mode === "dark";
  return createTheme({
    palette: {
      mode,
      primary: { main: isDark ? "#7c9dff" : "#2353ff" },
      secondary: { main: isDark ? "#4ef0d2" : "#06c7a8" },
      background: {
        default: isDark ? "#060911" : "#eef2ff",
        paper: isDark ? "#111828" : "#ffffff"
      }
    },
    shape: {
      borderRadius: 6
    },
    typography: {
      fontFamily: '"Sora", "Space Grotesk", "Segoe UI", sans-serif',
      h4: { fontWeight: 700 },
      h6: { fontWeight: 700 }
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            border: isDark ? "1px solid rgba(124,157,255,0.24)" : "1px solid rgba(64,96,255,0.16)",
            boxShadow: isDark
              ? "0 20px 40px rgba(0, 0, 0, 0.45)"
              : "0 16px 36px rgba(35, 83, 255, 0.14)",
            backdropFilter: "blur(8px)"
          }
        }
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 6
          }
        }
      }
    }
  });
}
