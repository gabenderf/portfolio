import type { ReactNode } from "react";

/** Etiqueta com borda fina (contador, estado). `tone` aplica .ok/.wait/.bad. */
export function Pill({ tone, children }: { tone?: "ok" | "wait" | "bad"; children: ReactNode }) {
  return <span className={tone ? `pill ${tone}` : "pill"}>{children}</span>;
}
