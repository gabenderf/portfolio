import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ICON_STROKE, ICONS, INK, letterJitter, lightsModel, lightsSvg, TWINE, TWINE_LAYERS, type IconName, type Letter } from "./art";
import { COMBINADO } from "./config";
import { mulberry32 } from "./random";

/** Letreiro de desenho: cada letra pula um pouco, com contorno de nanquim e sombra. */
export function Lettering({ text, seed }: { text: string; seed: number }) {
  const words = useMemo(() => {
    const out: Letter[][] = [[]];
    for (const l of letterJitter(text, seed)) {
      if (l) out[out.length - 1].push(l);
      else out.push([]);
    }
    return out.filter((w) => w.length > 0);
  }, [text, seed]);

  const letters = words.map((word, wi) => (
    <Fragment key={wi}>
      {wi > 0 ? " " : null}
      <span className="as-word">
        {word.map((l, li) => (
          <span key={li} className="as-letter" style={{ "--r": `${l.rot.toFixed(2)}deg`, "--y": `${l.dy.toFixed(3)}em` } as CSSProperties}>
            {l.ch}
          </span>
        ))}
      </span>
    </Fragment>
  ));

  return (
    <span className="as-lettering">
      <span className="sr-only">{text}</span>
      <span className="as-lettering__ink" aria-hidden="true">
        {letters}
      </span>
      <span className="as-lettering__fill" aria-hidden="true">
        {letters}
      </span>
    </span>
  );
}

/** Pisca-pisca pendurado no topo da página. */
export function Lights() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.round(el.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const html = useMemo(() => (width > 0 ? lightsSvg(lightsModel(width)) : ""), [width]);
  return <div ref={ref} className="as-lights" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}

const CONFETTI_COLORS = ["#FFC94A", "#FF5A5F", "#FFF4DA", "#5BC0FF", "#FF8AD8"];
const SQUIGGLE = "M-8 2Q-4 -6 0 2T8 2";
const CONFETTI_SHAPES = [
  (c: string) => <path d="M0 -9L2.6 -3.2L9 -2.8L4.1 1.4L5.6 7.6L0 4.3L-5.6 7.6L-4.1 1.4L-9 -2.8L-2.6 -3.2Z" fill={c} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />,
  (c: string) => <circle r="4.6" fill={c} stroke={INK} strokeWidth="1.7" />,
  (c: string) => (
    <g fill="none" strokeLinecap="round">
      <path d={SQUIGGLE} stroke={INK} strokeWidth="5.6" />
      <path d={SQUIGGLE} stroke={c} strokeWidth="2.6" />
    </g>
  ),
];

/** Estrelinhas e confetes que saltam do papel quando o nome aparece. */
export function Confetti({ seed }: { seed: number }) {
  const pieces = useMemo(() => {
    const rng = mulberry32(seed ^ 0x9e3779b9);
    return Array.from({ length: 30 }, (_, i) => {
      const angle = -Math.PI / 2 + (rng() - 0.5) * Math.PI * 1.9;
      const dist = 110 + rng() * 120;
      return {
        shape: i % 3,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        style: {
          "--dx": `${(Math.cos(angle) * dist).toFixed(1)}px`,
          "--dy": `${(Math.sin(angle) * dist * 0.85).toFixed(1)}px`,
          "--rot": `${((rng() - 0.5) * 600).toFixed(0)}deg`,
          "--delay": `${(rng() * 0.14).toFixed(2)}s`,
          "--dur": `${(1 + rng() * 0.7).toFixed(2)}s`,
          "--s": `${(12 + rng() * 10).toFixed(1)}px`,
        } as CSSProperties,
      };
    });
  }, [seed]);
  return (
    <span className="as-confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className="as-confetti__piece" style={p.style}>
          <svg viewBox="-10 -10 20 20">{CONFETTI_SHAPES[p.shape](p.color)}</svg>
        </span>
      ))}
    </span>
  );
}

function DoodleIcon({ name }: { name: IconName }) {
  return (
    <svg className="as-tag__icon" viewBox="0 0 32 32" aria-hidden="true">
      <g stroke={INK} strokeWidth={ICON_STROKE} strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name].map((part, i) => (
          <path key={i} d={part.d} fill={part.fill ?? "none"} />
        ))}
      </g>
    </svg>
  );
}

/** Etiqueta de presente, amarrada com barbante, com o combinado da troca. */
export function GiftTag() {
  return (
    <div className="as-tag">
      <svg className="as-tag__twine" viewBox="-44 -24 44 48" aria-hidden="true">
        {TWINE_LAYERS.map((layer) =>
          TWINE.map((d, i) => <path key={`${layer.color}-${i}`} d={d} fill="none" stroke={layer.color} strokeWidth={layer.width} strokeLinecap="round" />),
        )}
      </svg>
      <ul className="as-tag__list">
        {COMBINADO.map((item) => (
          <li key={item.icone} className="as-tag__row">
            <DoodleIcon name={item.icone} />
            <span>
              {item.rotulo} <strong className="as-tag__value">{item.valor}</strong>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Setinha rabiscada apontando para o papel. */
export function HintArrow() {
  return (
    <svg className="as-hint__arrow" viewBox="0 0 48 40" aria-hidden="true">
      <path d="M6 34C8 22 16 12 34 8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M25 4L35 7.6L28.6 16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
