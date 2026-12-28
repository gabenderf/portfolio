import { contact, LINKS } from "../content/site";
import { Icon } from "../ui/Icon";
import { Words } from "../ui/Words";

export function Contact() {
  return (
    <footer className="contact" id="contato">
      <div className="wrap">
        <h2>
          <Words text={contact.title} />
        </h2>
        <div className="contact__row">
          <div>
            <p className="lead">{contact.lead}</p>
            <a className="btn btn--light" href={LINKS.linkedin} target="_blank" rel="noopener">
              Conversar no LinkedIn <Icon name="external" />
            </a>
          </div>
          <ul>
            {contact.links.map((l) => (
              <li key={l.label}>
                <a href={l.href} {...(l.download ? { download: "" } : { target: "_blank", rel: "noopener" })}>
                  <strong>{l.label}</strong>
                  <span>{l.detail}</span>
                  <Icon name={l.download ? "download" : "external"} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="contact__end">
          Gabriel Anderson Filho, 2026. Feito com Claude Code. Todos os dados das demonstrações são fictícios.{" "}
          <a className="textlink" href="#topo">
            Voltar ao topo
          </a>
        </p>
      </div>
    </footer>
  );
}
