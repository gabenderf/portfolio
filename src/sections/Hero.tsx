import { useEffect, useRef, type CSSProperties } from "react";
import { hero } from "../content/site";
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

  // A mesa de telas inclina com o cursor. Só variáveis de CSS: o React não participa do movimento.
  useEffect(() => {
    const el = section.current!;
    if (still || !matchMedia("(hover: hover)").matches) return;
    const move = (e: PointerEvent) => {
      el.style.setProperty("--mx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
      el.style.setProperty("--my", (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    el.addEventListener("pointermove", move, { passive: true });
    return () => el.removeEventListener("pointermove", move);
  }, [still]);

  return (
    <section className="hero" id="topo" ref={section}>
      <div className="wall" aria-hidden="true">
        <div className="wall__tilt">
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
