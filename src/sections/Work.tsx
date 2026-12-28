import { orchestration, process, stack, tools } from "../content/site";
import { PageFacts } from "./PageFacts";
import { Words } from "../ui/Words";

/** Cinco etapas em ordem: a rolagem avança de uma para a outra, da esquerda para a direita. */
export function Work() {
  return (
    <section className="work" id="como-trabalho">
      <div className="pan">
        <div className="pan__view">
          <header className="wrap head">
            <h2>
              <Words text={process.title} />
            </h2>
            <p className="lead">Antes de qualquer linha, entendo onde o processo trava. Depois, estas cinco etapas, sempre nesta ordem.</p>
          </header>
          <ol className="pan__track" tabIndex={0} aria-label="Etapas do trabalho">
            {process.steps.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="wrap tools">
        <h2>
          <Words text="Minha bancada" />
        </h2>
        <ul className="tools__grid" data-brasa aria-label="Ferramentas de IA">
          {tools.map((t) => (
            <li key={t.name}>
              <img src={t.logo} alt="" width={t.wide ? 60 : 40} height="40" loading="lazy" />
              <strong>{t.name}</strong>
              <span>{t.detail}</span>
            </li>
          ))}
        </ul>
        <div className="tools__more">
          <div className="tools__orch">
            <h3>{orchestration.title}</h3>
            <p>{orchestration.text}</p>
            <a className="textlink" href={orchestration.href} target="_blank" rel="noopener">
              {orchestration.linkLabel}
            </a>
          </div>
          <dl className="tools__stack">
            {stack.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>{s.items}</dd>
              </div>
            ))}
          </dl>
        </div>
        <PageFacts />
      </div>
    </section>
  );
}
