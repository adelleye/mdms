import React from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import App from "./App";
import "./styles.css";
import { gridLeakTheme } from "./theme";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider theme={gridLeakTheme}>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
