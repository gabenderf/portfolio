import { useState } from "react";
import { integrations, ROUTES, SERVICES } from "../content/site";
import { Decisions } from "../ui/Decisions";
import { useTabs } from "../ui/useTabs";
import { SimFrame } from "../sims/SimFrame";
import { DataMap } from "./DataMap";
import { Words } from "../ui/Words";

function Lineage() {
  const [at, setAt] = useState(0);
  const route = ROUTES[at];
  const onKey = useTabs(setAt);

  return (
    <div className="lineage">
      <div className="chips" role="tablist" aria-label="Módulo de destino" onKeyDown={onKey}>
        {ROUTES.map((r, i) => (
          <button key={r.id} type="button" role="tab" id={`rota-${r.id}`} aria-selected={i === at} aria-controls="mapa" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>
            {r.label}
          </button>
        ))}
      </div>
      <div id="mapa" role="tabpanel" aria-labelledby={`rota-${route.id}`}>
        <p className="lineage__text">{route.text}</p>
        <DataMap at={at} onPick={setAt} />
      </div>
    </div>
  );
}

function Services() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const service = SERVICES[at];
  const sim = service.sims.find((s) => s.id === picked[service.id]) ?? service.sims[0];
  const pick = (id: string) => setPicked((p) => ({ ...p, [service.id]: id }));
  const onKey = useTabs(setAt);

  return (
    <div className="services">
      <div className="services__tabs" role="tablist" aria-label="Serviços que alimentam o painel" onKeyDown={onKey}>
        {SERVICES.map((s, i) => (
          <button key={s.id} type="button" role="tab" id={`servico-${s.id}`} aria-selected={i === at} aria-controls="servico" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>
            <span>{s.name}</span>
            <strong>{s.proof}</strong>
            <small>{s.proofText}</small>
          </button>
        ))}
      </div>
      <div className="services__panel" id="servico" role="tabpanel" aria-labelledby={`servico-${service.id}`}>
        <div className="services__copy">
          <p>{service.text}</p>
          <Decisions key={service.id} items={service.decisions} />
          {service.repo ? (
            <a className="textlink" href={service.repo} target="_blank" rel="noopener">
              Ver o código de demonstração
            </a>
          ) : null}
        </div>
        <div className="services__demo">
          <div className="services__bar">
            <div className="chips">
              {service.sims.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === sim.id} onClick={() => pick(s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
            <p>{sim.note}</p>
          </div>
          <SimFrame id={sim.id} />
        </div>
      </div>
    </div>
  );
}

export function Integrations() {
  return (
    <section className="dark" id="integracoes">
      <div className="wrap">
        <header className="head">
          <h2>
            <Words text={integrations.title} />
          </h2>
          <p className="lead">{integrations.lead}</p>
        </header>
        <Lineage />
        <h3 className="services__title">
          Três serviços que construí para o painel ter o que mostrar
        </h3>
        <Services />
      </div>
    </section>
  );
}
