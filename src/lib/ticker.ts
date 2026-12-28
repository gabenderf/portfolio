/**
 * Relógio compartilhado a ~30 fps para os efeitos contínuos (ondas, feixes, mapa e inclinação).
 * Mantém um único listener passivo de scroll (fora do rAF, onde o offset já está limpo após o commit)
 * e para sozinho quando a aba fica oculta.
 */
type Tick = (now: number, scrollY: number) => void;

const STEP_MS = 32;
const subs = new Set<Tick>();
let frame = 0;
let last = 0;
let listening = false;
let cachedY = 0;

const onScroll = () => {
  cachedY = window.scrollY;
};

const loop = (now: number) => {
  frame = 0;
  if (document.hidden || subs.size === 0) return;
  frame = requestAnimationFrame(loop);
  if (now - last < STEP_MS) return;
  last = now;
  subs.forEach((fn) => fn(now, cachedY));
};

const wake = () => {
  if (!frame && !document.hidden && subs.size > 0) frame = requestAnimationFrame(loop);
};

const onVisibility = () => {
  if (document.hidden) {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  } else {
    last = 0;
    cachedY = window.scrollY;
    wake();
  }
};

export function subscribeTick(fn: Tick): () => void {
  if (!listening) {
    listening = true;
    cachedY = window.scrollY;
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  subs.add(fn);
  wake();
  return () => {
    subs.delete(fn);
    if (subs.size === 0 && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}
