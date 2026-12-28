import { startTransition, StrictMode } from "react";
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
// No site publicado o HTML já vem montado (scripts/prerender.mjs): espera a primeira pintura acontecer
// (rAF corre antes do paint; setTimeout(0) dentro dele roda logo depois) e hidrata sem travar a tela.
if (root.hasChildNodes()) {
  requestAnimationFrame(() =>
    setTimeout(() => {
      startTransition(() => {
        hydrateRoot(root, tree);
      });
    }, 0),
  );
} else {
  createRoot(root).render(tree);
}
