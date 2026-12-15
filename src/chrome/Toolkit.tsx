import type { CSSProperties } from "react";
import { site } from "../content/site";
import { Reveal } from "./useReveal";

/**
 * Ferramentas de IA no formato de elementos da tabela periódica: número e símbolo no topo, o logotipo
 * no núcleo, com um elétron em órbita. O efeito é só CSS: um elemento de cada vez "acende" (anel de luz
 * na borda, logotipo ganhando a cor da marca e um brilho), em sequência, começando pelo T3 Code, que
 * coordena os outros. No hover, acende o que está sob o ponteiro.
 */
export function Toolkit() {
  const { toolkit: t } = site;
  return (
    <section className="band toolkit-band" id="ferramentas" aria-labelledby="toolkit-title">
      <div className="page-pad">
        <div className="container">
          <div className="toolkit">
            <Reveal className="toolkit__head">
              <span className="tag tag--gray">{t.tag}</span>
              <h2 className="t-h3" id="toolkit-title">
                {t.title}
              </h2>
              <p className="text-muted">{t.lead}</p>
            </Reveal>

            <Reveal as="ol" className="toolkit__grid" aria-label={t.listLabel} index={1}>
              {t.items.map((it, i) => (
                <li
                  key={it.name}
                  className={i === 0 ? "element element--lead" : "element"}
                  style={{ "--i": i } as CSSProperties}
                >
                  <span className="element__top" aria-hidden="true">
                    <span className="element__n">{String(i + 1).padStart(2, "0")}</span>
                    <span className="element__sym">{it.sym}</span>
                  </span>
                  <span className="element__core" aria-hidden="true">
                    <span className="element__orbit" />
                    <img
                      className={it.wide ? "element__logo element__logo--wide" : "element__logo"}
                      src={it.logo}
                      alt=""
                      width={48}
                      height={48}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="element__name">{it.name}</span>
                  <span className="element__detail">{it.detail}</span>
                </li>
              ))}
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
