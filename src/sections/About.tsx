import { about, principles } from "../content/site";
import { Words } from "../ui/Words";

export function About() {
  return (
    <section className="about" id="sobre">
      <div className="wrap">
        <div className="about__me">
          <img src="/gabriel.webp" alt={about.photoAlt} width="320" height="320" loading="lazy" />
          <div>
            <h2>
              <Words text={about.title} />
            </h2>
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
        <ol className="path">
          {about.timeline.map((t) => (
            <li key={t.what}>
              <span>{t.when}</span>
              <strong>{t.what}</strong>
              <p>{t.text}</p>
            </li>
          ))}
        </ol>
        <h2 className="about__rules">
          <Words text={principles.title} />
        </h2>
        <ul className="rules">
          {principles.items.map((p) => (
            <li key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
