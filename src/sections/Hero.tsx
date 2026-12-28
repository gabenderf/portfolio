import { useEffect, useRef, type CSSProperties } from "react";
import { hero } from "../content/site";
import { subscribeTick } from "../lib/ticker";
import { useReducedMotion } from "../lib/useReducedMotion";
import { Icon } from "../ui/Icon";
import { miniShot } from "../assets/screens";
import { useTheme } from "../lib/theme";
import { Words } from "../ui/Words";

/** As duas telas que mais aparecem na abertura são baixadas primeiro. */
const FIRST = ["expedicao", "b2b"];
const COLUMNS = [
  ["producao", "fechamento", "operadores"],
  ["expedicao", "b2b", "previsao"],
  ["semana", "tv", "maquinas"],
];

export function Hero() {
  const theme = useTheme();
  const still = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const tilt = useRef<HTMLDivElement>(null);

  // A mesa de telas inclina acompanhando o cursor no mesmo relógio de 30 fps das ondas,
  // sem reiniciar transições CSS nem herdar variáveis pela seção inteira; para assim que assenta.
  useEffect(() => {
    const el = section.current!;
    const target = tilt.current!;
    if (still || !matchMedia("(hover: hover)").matches) return;
    let vw = window.innerWidth || 1;
    let vh = window.innerHeight || 1;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let last = 0;
    let unsub: (() => void) | null = null;

    const onResize = () => {
      vw = window.innerWidth || 1;
      vh = window.innerHeight || 1;
    };
    const step = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.032;
      last = now;
      const ease = 1 - Math.exp(-dt * 4.5);
      cx += (tx - cx) * ease;
      cy += (ty - cy) * ease;
      if (Math.abs(tx - cx) < 0.008 && Math.abs(ty - cy) < 0.008) {
        cx = tx;
        cy = ty;
        target.style.transform = `rotateY(${cx.toFixed(3)}deg) rotateX(${cy.toFixed(3)}deg)`;
        unsub?.();
        unsub = null;
        last = 0;
        return;
      }
      target.style.transform = `rotateY(${cx.toFixed(3)}deg) rotateX(${cy.toFixed(3)}deg)`;
    };
    const move = (e: PointerEvent) => {
      tx = (e.clientX / vw - 0.5) * 7;
      ty = (e.clientY / vh - 0.5) * -6;
      if (!unsub) {
        last = performance.now();
        unsub = subscribeTick(step);
      }
    };
    window.addEventListener("resize", onResize, { passive: true });
    el.addEventListener("pointermove", move, { passive: true });
    return () => {
      unsub?.();
      window.removeEventListener("resize", onResize);
      el.removeEventListener("pointermove", move);
    };
  }, [still]);

  return (
    <section className="hero" id="topo" ref={section}>
      <div className="wall" aria-hidden="true">
        <div className="wall__tilt" ref={tilt}>
          <div className="wall__plane">
            {COLUMNS.map((names, c) => (
              <div className="wall__col" key={c}>
                {names.map((n, i) => (
                  <span className="tile" key={n} style={{ "--i": c + i } as CSSProperties}>
                    <img src={miniShot(n, theme)} alt="" width="800" height="500" decoding="async" fetchPriority={FIRST.includes(n) ? "high" : "low"} />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap hero__copy">
        <h1>
          <span className="hero__line">
            <Words text={hero.line1} />
          </span>{" "}
          <span className="hero__line">
            <Words text={hero.line2} />
          </span>
        </h1>
        <p className="hero__lead">Sou Gabriel. Coordeno a operação digital de uma distribuidora e construo, com IA, os sistemas que ela usa todo dia.</p>
        <div className="actions">
          <a className="btn" href="#saas-hope">
            Usar o SaaS Hope <Icon name="arrow" />
          </a>
          <a className="btn btn--quiet" href="#sobre">
            Sobre mim
          </a>
        </div>
      </div>
    </section>
  );
}
