/**
 * Estado da demonstração, compartilhado pela página inteira: qual tela está aberta e se está ampliada.
 * Há um único iframe do SaaS Hope; módulos, busca e links profundos só mudam a rota dele.
 */
import { useSyncExternalStore } from "react";
import { findScreen } from "../content/modules";

export interface DemoState {
  path: string;
  expanded: boolean;
}

const FIRST: DemoState = { path: "expedicao", expanded: false };
let state = FIRST;
const listeners = new Set<() => void>();
let opener: HTMLElement | null = null;

function set(next: Partial<DemoState>) {
  const merged = { ...state, ...next };
  if (merged.path === state.path && merged.expanded === state.expanded) return;
  state = merged;
  listeners.forEach((l) => l());
}

const HASH = "#demo/";
export const demoHash = (path: string) => `${HASH}${path}`;

/** Endereços do site anterior que podem estar em mensagens e postagens. */
const OLD: Record<string, string> = {
  "hope-saas/visao-geral": "expedicao",
  "hope-saas/devolucoes": "expedicao/devolucoes",
  "hope-saas/desempenho": "expedicao/desempenho",
  "hope-saas/conciliacao": "conciliacao/semana",
  "hope-saas/taxas": "conciliacao/taxas",
  "hope-saas/modo-tv": "tv",
  "previsao/previsao": "expedicao/previsao",
  "previsao/planejamento": "expedicao/planejamento",
  "etiquetas/nota": "etiquetas",
  "etiquetas/livre": "etiquetas/livre",
};

export function pathFromHash(hash: string): string | null {
  const path = hash.startsWith(HASH) ? hash.slice(HASH.length) : OLD[hash.slice(1)];
  return path && findScreen(path) ? path : null;
}

/** Troca a tela no lugar, sem ampliar. */
export const showScreen = (path: string) => set({ path });

/** Troca a tela e amplia. */
export function openScreen(path: string) {
  if (!state.expanded) opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  set({ path, expanded: true });
}

export function closeScreen() {
  set({ expanded: false });
  opener?.focus({ preventScroll: true });
  opener = null;
}

export function useDemo(): DemoState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => FIRST,
  );
}
