import { useState, type CSSProperties } from "react";
import { MODULES, NEXT_MODULE, type Module } from "../content/modules";
import { LINKS, saas } from "../content/site";
import { openScreen } from "../demo/store";
import { Icon } from "../ui/Icon";
import { MODULE_SHOT, shot } from "../assets/screens";
import { useTheme } from "../lib/theme";
import { Words } from "../ui/Words";

function Card({ m }: { m: Module }) {
  const [why, setWhy] = useState(false);
  const theme = useTheme();
  const picture = MODULE_SHOT[m.id];
  const [first, ...others] = m.screens;
  return (
    <article className="card">
      <div className="card__copy">
        <h3>{m.name}</h3>
        <p className="card__headline">{m.headline}</p>
        <div className="seg" role="group" aria-label={`Conteúdo de ${m.name}`}>
          <button type="button" aria-pressed={!why} onClick={() => setWhy(false)}>
            O que resolve
          </button>
          <button type="button" aria-pressed={why} onClick={() => setWhy(true)}>
            Decisões de engenharia
          </button>
        </div>
        {why ? (
          <dl className="card__text" key="why">
            {m.decisions.map((d) => (
              <div key={d.title}>
                <dt>{d.title}</dt>
                <dd>{d.text}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <dl className="card__text" key="what">
            <div>
              <dt>Antes</dt>
              <dd>{m.before}</dd>
            </div>
            <div>
              <dt>Hoje</dt>
              <dd>{m.now}</dd>
            </div>
            <div className="card__proof">
              <dt className="sr">Prova</dt>
              <dd>{m.proof}</dd>
            </div>
          </dl>
        )}
        <p className="card__since">
          {m.since}
          {m.state === "implantacao" ? ", em implantação com a equipe" : ""}. {m.pending}
        </p>
      </div>
      <div className="card__side">
        <button type="button" className="card__shot" onClick={() => openScreen(first.path)} aria-label={`Abrir ${m.name}, ${first.label}`}>
          <img src={shot(picture.name, theme)} alt={picture.alt} width="1280" height="800" loading="lazy" decoding="async" />
        </button>
        <ul className="pills" aria-label={`Telas de ${m.name}`}>
          <li>
            <button type="button" className="pill pill--main" onClick={() => openScreen(first.path)}>
              Abrir {first.label} <Icon name="expand" size={15} />
            </button>
          </li>
          {others.map((s) => (
            <li key={s.path}>
              <button type="button" className="pill" title={s.text} onClick={() => openScreen(s.path)}>
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/** Os módulos como um baralho: cada um cobre o anterior conforme a página rola. */
export function Modules() {
  return (
    <section className="deck" id="modulos">
      <div className="wrap">
        <header className="head">
          <h2>
            <Words text={saas.modulesTitle} />
          </h2>
          <p className="lead">{saas.modulesLead}</p>
        </header>
        <ol className="deck__cards" style={{ "--n": MODULES.length } as CSSProperties}>
          {MODULES.map((m, i) => (
            <li key={m.id} id={`modulo-${m.id}`} style={{ "--i": i } as CSSProperties}>
              <Card m={m} />
            </li>
          ))}
        </ol>
        <p className="deck__next">
          {NEXT_MODULE}{" "}
          <a className="textlink" href={LINKS.saasRepo} target="_blank" rel="noopener">
            Ver o código de demonstração
          </a>
        </p>
      </div>
    </section>
  );
}
