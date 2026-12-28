import type { CSSProperties } from "react";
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
      </div>
      <div className="rules" data-travessia>
        <div className="rules__stage">
          <h2>
            <Words text={principles.title} />
          </h2>
          <ul>
            {principles.items.map((p, i) => (
              <li key={p.title} style={{ "--i": i } as CSSProperties}>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
