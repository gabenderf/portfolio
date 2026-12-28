const GLASS = ".btn, .rail__name, .chips button, .pill, .tools__grid li, .map__node";

/** Diz ao vidro sob o cursor onde a luz bate (vidro.css lê --lx e --ly). Um ouvinte só para a página inteira. */
export function followLight() {
  if (!matchMedia("(hover: hover)").matches) return;
  document.addEventListener(
    "pointermove",
    (e) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>(GLASS) : null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--lx", `${Math.round(e.clientX - r.left)}px`);
      el.style.setProperty("--ly", `${Math.round(e.clientY - r.top)}px`);
    },
    { passive: true },
  );
}
