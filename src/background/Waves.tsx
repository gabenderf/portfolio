import { useEffect, useRef } from "react";
import { useReducedMotion } from "../lib/useReducedMotion";
import { startWaves, type Waves as Engine, type Tones } from "./waves-engine";
import { useTheme, type Theme } from "../lib/theme";

/** Espelha --papel-* e --brasa-* de cores.css para evitar getComputedStyle na abertura. */
const THEME_TONES: Record<Theme, Tones> = {
  light: ["#c9c8c5", "#eceae6", "#f8f7f3", "#ffdb7d", "#ff9a2e", "#f8401c"],
  dark: ["#1b1b1c", "#2d2d2f", "#3f3f42", "#5e2313", "#b0330e", "#e25c14"],
};

export function Waves() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const still = useReducedMotion();
  const theme = useTheme();
  const initialTheme = useRef(theme);

  useEffect(() => {
    engine.current = startWaves(canvas.current!, THEME_TONES[initialTheme.current], still);
    return () => {
      engine.current?.stop();
      engine.current = null;
    };
  }, [still]);

  useEffect(() => {
    initialTheme.current = theme;
    engine.current?.tone(THEME_TONES[theme]);
  }, [theme]);

  return <canvas className="waves" ref={canvas} aria-hidden="true" />;
}
