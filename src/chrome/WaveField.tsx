import { useEffect, useRef } from "react";

/** Fundo de ondas em canvas, visível na página inteira (main e rodapé). */
export function WaveField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    let rafId = 0;

    // Adia o import/boot do canvas para depois da primeira pintura/hidratação.
    rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      void import("./waveEngine")
        .then(({ createWaveEngine }) => {
          if (cancelled) return;
          const zones = Array.from(document.querySelectorAll("main, #contato"));
          cleanup = createWaveEngine(canvas, glowRef.current, zones);
        })
        .catch((err) => console.error(err));
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanup?.();
    };
  }, []);

  return (
    <div id="wave-root" aria-hidden="true">
      <canvas id="wave-canvas" ref={canvasRef} />
      <div className="wave-glow" ref={glowRef} />
    </div>
  );
}
