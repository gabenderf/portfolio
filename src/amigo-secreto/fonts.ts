import { useEffect, useState } from "react";

export const FONT_PEN = (px: number) => `600 ${px}px Caveat, "Segoe Print", cursive`;
export const FONT_BODY = (px: number, weight = 500) => `${weight} ${px}px "Shantell Sans", "Comic Sans MS", sans-serif`;

/** Espera as fontes que vão para o canvas (canvas não troca de fonte depois de desenhar). */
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
    void loadFonts(sample).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [sample]);
  return ready;
}
