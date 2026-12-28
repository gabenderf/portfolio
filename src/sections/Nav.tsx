import { useEffect, useRef, useState, type ReactNode } from "react";
import { nav } from "../content/site";
import { Icon } from "../ui/Icon";

export function Nav({ onSearch, children }: { onSearch: () => void; children?: ReactNode }) {
  const [current, setCurrent] = useState("");
  const [open, setOpen] = useState(false);
  const linksRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const sections = nav.map((l) => document.querySelector(l.href)).filter((el): el is Element => el !== null);
    // Uma faixa fina no meio da tela: a seção que a cruza é a atual.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setCurrent(`#${e.target.id}`);
          else setCurrent((c) => (c === `#${e.target.id}` ? "" : c));
        }
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  // Move a pílula ativa via clip-path (zero reflows durante a transição elástica, diferente de left/right por âncora).
  useEffect(() => {
    const bar = linksRef.current;
    const pill = pillRef.current;
    if (!bar || !pill) return;
    const update = () => {
      const active = current ? bar.querySelector<HTMLAnchorElement>(`a[href="${current}"]`) : null;
      const bw = bar.clientWidth;
      if (!active || !bw) {
        pill.style.opacity = "0";
        return;
      }
      const left = active.offsetLeft;
      const right = Math.max(0, bw - (left + active.offsetWidth));
      pill.style.clipPath = `inset(0px ${right}px 0px ${left}px round 99px)`;
      pill.style.opacity = "1";
    };
    update();
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, [current]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest(".nav")) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);

  return (
    <header className="nav">
      <a className="nav__brand" href="#topo">
        Gabriel <span>Anderson Filho</span>
      </a>
      <nav id="menu" className="nav__links" ref={linksRef} data-open={open || undefined} aria-label="Seções" onClick={() => setOpen(false)}>
        <span className="nav__pill" ref={pillRef} aria-hidden="true" />
        {nav.map((l) => (
          <a key={l.href} href={l.href} aria-current={current === l.href ? "true" : undefined}>
            {l.label}
          </a>
        ))}
      </nav>
      {children}
      <button type="button" className="nav__search" onClick={onSearch} aria-keyshortcuts="Control+K Meta+K">
        <Icon name="search" />
        <span className="nav__search-text">Buscar tela</span>
        <kbd>Ctrl K</kbd>
      </button>
      <button type="button" className="nav__menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
        <Icon name={open ? "close" : "menu"} size={22} />
        <span className="sr">Menu</span>
      </button>
    </header>
  );
}
