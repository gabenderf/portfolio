import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();
const current = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** O sistema embutido lê o tema dele do localStorage; gravar antes faz o iframe já nascer no tema da página. */
function tellHope(theme: Theme) {
  try {
    const saved = JSON.parse(localStorage.getItem("hope-ui") ?? "null") ?? { state: {}, version: 1 };
    localStorage.setItem("hope-ui", JSON.stringify({ ...saved, state: { ...saved.state, theme, tvTheme: theme } }));
  } catch {
    /* sem storage: o sistema abre no tema claro */
  }
  document.querySelector<HTMLIFrameElement>(".hope iframe")?.contentDocument?.documentElement.setAttribute("data-theme", theme);
}

export const startTheme = () => tellHope(current());

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  tellHope(theme);
  listeners.forEach((l) => l());
}

/** Faz a troca com uma abertura circular a partir do botão. */
function reveal(from: HTMLElement, change: () => void) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !document.startViewTransition) return change();
  const r = from.getBoundingClientRect();
  const root = document.documentElement;
  root.style.setProperty("--ox", `${r.left + r.width / 2}px`);
  root.style.setProperty("--oy", `${r.top + r.height / 2}px`);
  document.startViewTransition(() => flushSync(change));
}

const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* vale só para esta visita */
  }
};

export function toggleTheme(from: HTMLElement) {
  const next: Theme = current() === "dark" ? "light" : "dark";
  save("tema", next);
  reveal(from, () => apply(next));
}

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useTheme = () => useSyncExternalStore(listen, current, () => "light" as Theme);
