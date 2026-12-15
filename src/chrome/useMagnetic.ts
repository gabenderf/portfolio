import { reducedMotionQuery } from "../lib/useReducedMotion";

const SETTLE =
  "background-color var(--dur-hover) var(--ease-standard), color var(--dur-hover) var(--ease-standard), border-color var(--dur-hover) var(--ease-standard), translate 620ms var(--ease-spring)";

/** Ref callback (com cleanup): o elemento "puxa" em direção ao cursor. Cacheia o centro no enter e usa rAF. */
function magneticRef(el: HTMLElement | null): (() => void) | void {
  if (!el) return;
  const reduce = reducedMotionQuery();
  let cx = 0;
  let cy = 0;
  let hasRect = false;
  let raf = 0;
  let tx = 0;
  let ty = 0;

  const apply = () => {
    raf = 0;
    el.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
  };
  const onEnter = () => {
    el.style.transition = "";
    const r = el.getBoundingClientRect();
    cx = r.left + r.width * 0.5;
    cy = r.top + r.height * 0.5;
    hasRect = true;
  };
  const onMove = (e: PointerEvent) => {
    if (reduce.matches) return;
    if (!hasRect) onEnter();
    tx = (e.clientX - cx) * 0.28;
    ty = (e.clientY - cy) * 0.34;
    if (!raf) raf = requestAnimationFrame(apply);
  };
  const onLeave = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    hasRect = false;
    el.style.transition = SETTLE;
    el.style.translate = "";
  };
  el.addEventListener("pointermove", onMove, { passive: true });
  el.addEventListener("pointerleave", onLeave, { passive: true });
  el.addEventListener("pointerenter", onEnter, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerleave", onLeave);
    el.removeEventListener("pointerenter", onEnter);
    el.style.translate = "";
    el.style.transition = "";
  };
}

/** Uso: <a ref={useMagnetic()} data-magnetic>. O callback é estável e vale para qualquer elemento. */
export function useMagnetic() {
  return magneticRef;
}
