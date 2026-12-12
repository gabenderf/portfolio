import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { patternSvg } from "./art";
import "./styles.css";

document.documentElement.style.setProperty("--as-pattern", `url("data:image/svg+xml,${encodeURIComponent(patternSvg())}")`);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
