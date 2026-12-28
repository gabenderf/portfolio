import { useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "../lib/useReducedMotion";
import { startWaves, type Waves as Engine, type Tones } from "./waves-engine";
import { useTheme } from "../lib/theme";

const tonesNow = (): Tones => {
  const css = getComputedStyle(document.documentElement);
  return ["--papel-fundo", "--papel-meio", "--papel-luz", "--brasa-1", "--brasa-2", "--brasa-3"].map((v) => css.getPropertyValue(v).trim()) as Tones;
};

export function Waves() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const still = useReducedMotion();
  const theme = useTheme();

  useLayoutEffect(() => {
    engine.current = startWaves(canvas.current!, tonesNow(), still);
    return () => engine.current?.stop();
  }, [still]);
  useLayoutEffect(() => {
    engine.current?.tone(tonesNow());
  }, [theme]);

  return <canvas className="waves" ref={canvas} aria-hidden="true" />;
}
