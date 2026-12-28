import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./styles/cores.css";
import "./styles/site.css";
import "./styles/vidro.css";
import "./styles/cards.css";
import "./styles/map.css";
import "./styles/rules.css";
import { App } from "./App";
import { followLight } from "./effects/light";
import { startTheme } from "./lib/theme";

const root = document.getElementById("root")!;
const tree = (
  <StrictMode>
    <App />
  </StrictMode>
);

startTheme();
followLight();
// No site publicado o HTML já vem montado (scripts/prerender.mjs): o navegador pinta antes de o React assumir.
if (root.hasChildNodes()) requestAnimationFrame(() => hydrateRoot(root, tree));
else createRoot(root).render(tree);
