import { useEffect, useRef, useState } from "react";
import { navContent as nav } from "../content/hero";
import { reducedMotionQuery } from "../lib/useReducedMotion";
import { Btn } from "./Btn";

const SPY_IDS = ["topo", "trabalho", "plataforma", "como-trabalho", "principios", "contato"];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("topo");
  const [scrolled, setScrolled] = useState(false);
  const [meta, setMeta] = useState(nav.brandMeta);
  const shuffleTimer = useRef(0);
  const shuffleStop = useRef(0);

  // scroll spy sob demanda: não lê offsetTop no mount com scrollY=0 (preserva content-visibility: auto na carga inicial)
  useEffect(() => {
    let raf = 0;
    let measureRaf = 0;
    let offsets: { id: string; top: number }[] = [];
    let ro: ResizeObserver | null = null;

    const measure = () => {
      measureRaf = 0;
      const next: { id: string; top: number }[] = [];
      for (const id of SPY_IDS) {
        const el = document.getElementById(id);
        if (el) next.push({ id, top: el.offsetTop });
      }
      offsets = next;
      if (!ro && typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(onResize);
        ro.observe(document.body);
      }
    };

    const mark = () => {
      raf = 0;
      const scrollY = window.scrollY;
      const nextScrolled = scrollY > 24;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      if (scrollY <= 24) {
        setCurrent((prev) => (prev === "topo" ? prev : "topo"));
        return;
      }
      if (!offsets.length) measure();
      const y = scrollY + 140;
      let cur = "topo";
      for (let i = 0; i < offsets.length; i++) {
        if (offsets[i].top <= y) cur = offsets[i].id;
      }
      setCurrent((prev) => (prev === cur ? prev : cur));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(mark);
    };
    const onResize = () => {
      if (!offsets.length) return;
      if (!measureRaf) {
        measureRaf = requestAnimationFrame(() => {
          measure();
          mark();
        });
      }
    };

    if (window.scrollY > 24) mark();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(measureRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, []);

  // limpeza do efeito "embaralhar" da marca
  useEffect(
    () => () => {
      clearInterval(shuffleTimer.current);
      clearTimeout(shuffleStop.current);
    },
    [],
  );

  const shuffle = () => {
    if (reducedMotionQuery().matches) return;
    clearInterval(shuffleTimer.current);
    clearTimeout(shuffleStop.current);
    const original = nav.brandMeta;
    const chars = "01";
    shuffleTimer.current = window.setInterval(() => {
      setMeta([...original].map((ch) => (ch === " " || ch === "·" ? ch : chars[(Math.random() * 2) | 0])).join(""));
    }, 60);
    shuffleStop.current = window.setTimeout(() => {
      clearInterval(shuffleTimer.current);
      setMeta(original);
    }, 420);
  };

  // Menu mobile: fecha com Esc ou toque fora do cabeçalho.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".site-nav")) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const linkProps = (href: string) => ({
    href,
    "aria-current": current === href.slice(1) ? ("true" as const) : undefined,
  });

  return (
    <header className="site-nav" data-scrolled={scrolled ? "" : undefined}>
      <a className="brand" href="#topo" onPointerEnter={shuffle}>
        <span className="brand__name">
          {nav.brandName} <span className="brand__surname">{nav.brandSurname}</span>
        </span>
        <span className="brand__meta t-micro">{meta}</span>
      </a>
      <button
        className="nav-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="nav-panel"
        onClick={() => setOpen((o) => !o)}
      >
        {nav.menuLabel}
      </button>
      <nav
        className={open ? "nav-panel is-open" : "nav-panel"}
        id="nav-panel"
        aria-label={nav.sectionsLabel}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
      >
        {nav.links.map((l) => (
          <a key={l.href} className="nav-link" {...linkProps(l.href)}>
            {l.label}
          </a>
        ))}
        <Btn variant="white" icon="arrow" magnetic {...linkProps(nav.cta.href)}>
          {nav.cta.label}
        </Btn>
      </nav>
    </header>
  );
}
