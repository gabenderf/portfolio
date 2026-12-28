import { subscribeTick } from "../lib/ticker";

const GLASS = ".btn, .rail__name, .chips button, .pill, .tools__grid li, .map__node";

/**
 * Diz ao vidro sob o cursor onde a luz bate (vidro.css lê --lx e --ly).
 * Guarda os retângulos em WeakMap por geração de scroll/resize (máx. 1 getBoundingClientRect por peça)
 * e alinha as escritas no relógio compartilhado de 30 fps (só ativo enquanto o ponteiro se move).
 */
export function followLight() {
  if (!matchMedia("(hover: hover)").matches) return;
  const rects = new WeakMap<HTMLElement, { gen: number; rect: DOMRect }>();
  let gen = 1;
  let lastEl: HTMLElement | null = null;
  let lastX = -1;
  let lastY = -1;
  let pendingX = 0;
  let pendingY = 0;
  let pendingTarget: EventTarget | null = null;
  let dirty = false;
  let unsub: (() => void) | null = null;

  const invalidate = () => {
    gen++;
  };
  window.addEventListener("scroll", invalidate, { passive: true });
  window.addEventListener("resize", invalidate, { passive: true });

  const flush = () => {
    if (!dirty) {
      unsub?.();
      unsub = null;
      return;
    }
    dirty = false;
    const t = pendingTarget;
    const el = t instanceof Element ? t.closest<HTMLElement>(GLASS) : null;
    if (!el) return;
    let cached = rects.get(el);
    if (!cached || cached.gen !== gen) {
      cached = { gen, rect: el.getBoundingClientRect() };
      rects.set(el, cached);
    }
    const lx = Math.round(pendingX - cached.rect.left);
    const ly = Math.round(pendingY - cached.rect.top);
    if (el === lastEl && Math.abs(lx - lastX) + Math.abs(ly - lastY) < 2) return;
    lastEl = el;
    lastX = lx;
    lastY = ly;
    el.style.setProperty("--lx", `${lx}px`);
    el.style.setProperty("--ly", `${ly}px`);
  };

  document.addEventListener(
    "pointermove",
    (e) => {
      pendingX = e.clientX;
      pendingY = e.clientY;
      pendingTarget = e.target;
      dirty = true;
      if (!unsub) unsub = subscribeTick(flush);
    },
    { passive: true },
  );
}
