import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFontsReady } from "./fonts";
import { buildMesh, PAPER_W, PaperRenderer, paintPaperTexture, type PaperView } from "./paper";

/** Tempo de um toque (um estágio do papel). */
const STEP_MS = 720;

interface Props {
  name: string;
  seed: number;
  /** Estágio pedido: 0 (amassado) até TAPS (liso). O papel anima até ele. */
  step: number;
  interactive: boolean;
  label: string;
  reduced: boolean;
  onTap?: () => void;
  /** Chamado quando a animação chega no estágio pedido. */
  onSettled?: (step: number) => void;
  children?: ReactNode;
}

export function PaperStage({ name, seed, step, interactive, label, reduced, onTap, onSettled, children }: Props) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const texture = useRef<{ canvas: HTMLCanvasElement; unit: number } | null>(null);
  const view = useRef<PaperView | null>(null);
  const progress = useRef(step);
  const raf = useRef(0);
  const settledRef = useRef(onSettled);
  useLayoutEffect(() => {
    settledRef.current = onSettled;
  });

  const fontsReady = useFontsReady(name);
  const renderer = useMemo(() => new PaperRenderer(buildMesh(seed)), [seed]);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !view.current || !texture.current) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderer.draw(ctx, texture.current.canvas, texture.current.unit, progress.current, view.current);
  }, [renderer]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !fontsReady) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      canvas.width = w;
      canvas.height = h;
      const unit = ((rect.width * 0.84) / PAPER_W) * dpr;
      view.current = {
        cx: w / 2,
        cy: h * 0.47,
        unit,
        outline: 2.6 * dpr,
        crease: 1.15 * dpr,
        shadow: { dx: 0, dy: 7 * dpr, alpha: 0.3 },
      };
      if (texture.current?.unit !== unit) texture.current = { canvas: paintPaperTexture(name, unit, seed), unit };
      paint();
    };
    texture.current = null;
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [fontsReady, name, seed, paint]);

  useEffect(() => {
    const from = progress.current;
    const duration = reduced ? 0 : Math.abs(step - from) * STEP_MS;
    const start = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      progress.current = step;
      paint();
      settledRef.current?.(step);
    };
    if (duration === 0) {
      finish();
      return;
    }
    const tick = (now: number) => {
      if (done) return;
      const t = Math.min(1, (now - start) / duration);
      if (t >= 1) return finish();
      progress.current = from + (step - from) * t;
      paint();
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    // Se a aba parar de desenhar quadros no meio (fica em segundo plano), o papel chega ao fim mesmo assim.
    const safety = setTimeout(finish, duration + 150);
    return () => {
      done = true;
      cancelAnimationFrame(raf.current);
      clearTimeout(safety);
    };
  }, [step, reduced, paint]);

  const handleClick = () => {
    if (!interactive) return;
    onTap?.();
    if (!reduced) {
      buttonRef.current?.animate(
        [
          { transform: "scale(1, 1)" },
          { transform: "scale(1.06, 0.9)", offset: 0.25 },
          { transform: "scale(0.96, 1.05)", offset: 0.55 },
          { transform: "scale(1, 1)" },
        ],
        { duration: 420, easing: "ease-out" },
      );
    }
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className="as-stage"
      aria-label={label}
      aria-disabled={!interactive}
      tabIndex={interactive ? 0 : -1}
      onClick={handleClick}
      data-idle={interactive && step === 0 && !reduced ? "" : undefined}
    >
      <span className="as-stage__wiggle">
        <canvas ref={canvasRef} className="as-stage__canvas" />
      </span>
      {children}
    </button>
  );
}
