import React from "react";
import ReactDOM from "react-dom/client";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { createAppTheme } from "./app/theme";
import { App } from "./app/App";
import { AppErrorBoundary } from "./app/AppErrorBoundary";
import { useMemo, useState } from "react";

const MODE_KEY = "meshdrop.theme-mode";

function AppRoot() {
  // Keep selected theme mode in localStorage for next visit.
  const [mode, setMode] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem(MODE_KEY);
    return saved === "dark" ? "dark" : "light";
  });
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {/* Global runtime safety net for unexpected React errors. */}
      <AppErrorBoundary>
        <App
          themeMode={mode}
          onToggleTheme={() =>
            setMode((prev) => {
              const next = prev === "dark" ? "light" : "dark";
              localStorage.setItem(MODE_KEY, next);
              return next;
            })
          }
        />
      </AppErrorBoundary>
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppRoot />
  </React.StrictMode>
);
