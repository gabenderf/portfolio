import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./styles/design-tokens.css";
import "./styles/site.css";
import { App } from "./App";

const rootEl = document.getElementById("root")!;
const tree = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (rootEl.hasChildNodes()) {
  // Permite que o navegador conclua a primeira pintura (FCP/LCP) do HTML pré-renderizado antes de hidratar.
  const hydrate = () => hydrateRoot(rootEl, tree);
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(hydrate);
  else hydrate();
} else {
  createRoot(rootEl).render(tree);
}
