import { useEffect, useState } from "react";

export const FONT_PEN = (px: number) => `600 ${px}px Caveat, "Segoe Print", cursive`;
export const FONT_BODY = (px: number, weight = 500) => `${weight} ${px}px "Shantell Sans", "Comic Sans MS", sans-serif`;

/** Carrega apenas a fonte manuscrita usada no canvas do papel (mais rápido no primeiro quadro). */
export function loadPaperFont(sample: string): Promise<void> {
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2500));
  return Promise.race([document.fonts.load(FONT_PEN(40), sample || "a").then(() => undefined), timeout]).catch(() => undefined);
}

/** Espera todas as fontes usadas na imagem final de "Salvar quem eu tirei". */
export function loadFonts(sample: string): Promise<void> {
  const loads = [
    document.fonts.load(FONT_PEN(40), sample || "a"),
    document.fonts.load("40px Chewy", sample || "a"),
    document.fonts.load(FONT_BODY(16), "a"),
    document.fonts.load(FONT_BODY(16, 700), "a"),
  ];
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 3500));
  return Promise.race([Promise.all(loads).then(() => undefined), timeout]).catch(() => undefined);
}

export function useFontsReady(sample: string): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void loadPaperFont(sample).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [sample]);
  return ready;
}
