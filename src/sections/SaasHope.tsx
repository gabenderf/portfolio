import { useEffect, useRef, useState } from "react";
import { findScreen, MODULES, SCREEN_COUNT } from "../content/modules";
import { saas } from "../content/site";
import { HOPE_BASE, HopeFrame, seedSession } from "../demo/HopeFrame";
import { closeScreen, demoHash, openScreen, pathFromHash, showScreen, useDemo } from "../demo/store";
import { Icon } from "../ui/Icon";
import { Words } from "../ui/Words";

export function SaasHope() {
  const { path, expanded } = useDemo();
  const found = findScreen(path);
  const module = found?.module ?? MODULES[0];
  const screen = found?.screen ?? MODULES[0].screens[0];
  const rail = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [copied, setCopied] = useState(false);

  // Só ativa ou acorda o iframe após a seção assentar na tela (~160 ms), evitando travar rolagem rápida por cima dela.
  // Ao sair da tela, pausa imediatamente (0 ms). Se o usuário ampliar, acorda na hora.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (e.isIntersecting) {
          timer = window.setTimeout(() => {
            setNear(true);
            setInView(true);
          }, 160);
        } else {
          setInView(false);
        }
      },
      { rootMargin: "40px 0px" },
    );
    io.observe(el);
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, []);

  // Link direto para uma tela: #demo/conciliacao/semana
  useEffect(() => {
    const read = () => {
      const target = pathFromHash(window.location.hash);
      if (target) openScreen(target);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  /* O mesmo <dialog> serve nos dois tamanhos: aberto no fluxo da página ou em modal. Assim o iframe
     nunca sai do DOM, e ampliar não recarrega o sistema nem perde o que a pessoa fez nele. */
  useEffect(() => {
    const d = dialog.current!;
    if (expanded === d.matches(":modal")) return;
    d.close();
    if (expanded) d.showModal();
    else d.setAttribute("open", "");
  }, [expanded]);

  useEffect(() => {
    const url = expanded ? demoHash(path) : window.location.hash.startsWith("#demo/") ? window.location.pathname : null;
    if (url) window.history.replaceState(null, "", url);
  }, [expanded, path]);

  // No celular os menus são faixas que rolam: a tela atual fica sempre à vista.
  const shown = useRef(path);
  useEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    rail.current?.querySelectorAll<HTMLElement>("[data-on] .rail__name, [aria-current]").forEach((el) => {
      const strip = el.closest<HTMLElement>("ul") ?? rail.current!;
      const gap = el.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: strip.scrollLeft + gap - (strip.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
    });
  }, [path]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/${demoHash(path)}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="saas" id="saas-hope">
      <div className="wrap">
        <header className="saas__head">
          <h2>
            <Words text={saas.title} />
          </h2>
          <p className="lead">
            É o próprio sistema, com dados fictícios, rodando no seu navegador: {MODULES.length - 1} módulos e {SCREEN_COUNT} telas, com um login só.
          </p>
        </header>

        <div className="saas__body">
          <div className="rail" ref={rail}>
            {MODULES.map((m) => {
              const on = m.id === module.id;
              return (
                <div key={m.id} className="rail__module" data-on={on || undefined}>
                  <button type="button" className="rail__name" aria-expanded={on} onClick={() => showScreen(m.screens[0].path)}>
                    {m.name}
                  </button>
                  {on ? (
                    <ul>
                      {m.screens.map((s) => (
                        <li key={s.path}>
                          <button type="button" aria-current={s.path === screen.path ? "true" : undefined} onClick={() => showScreen(s.path)}>
                            {s.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="stage" ref={stage}>
            <dialog
              className="viewer"
              ref={dialog}
              open
              aria-label="Demonstração do SaaS Hope"
              onClose={() => {
                // Esc fecha o modal por conta própria: devolve o painel ao fluxo da página.
                if (dialog.current && !dialog.current.open) {
                  dialog.current.setAttribute("open", "");
                  closeScreen();
                }
              }}
              onClick={(e) => {
                if (expanded && e.target === e.currentTarget) closeScreen();
              }}
            >
              <div className="viewer__box">
                <div className="viewer__bar">
                  <p>
                    <strong>{screen.label}</strong> <span>{screen.text}</span>
                  </p>
                  {expanded ? (
                    <button type="button" className="tool" onClick={copyLink}>
                      <Icon name="link" /> <span>{copied ? "Link copiado" : "Copiar link"}</span>
                    </button>
                  ) : null}
                  <a className="tool" href={HOPE_BASE + path} target="_blank" rel="noopener" onClick={seedSession}>
                    <Icon name="external" /> <span>Nova aba</span>
                  </a>
                  <button type="button" className="tool" onClick={() => (expanded ? closeScreen() : openScreen(path))}>
                    <Icon name={expanded ? "close" : "expand"} /> <span>{expanded ? "Fechar" : "Ampliar"}</span>
                  </button>
                </div>
                <HopeFrame path={path} title={`SaaS Hope: ${module.name}, ${screen.label}`} active={near || expanded} visible={inView || expanded} onNavigate={showScreen} />
              </div>
            </dialog>
          </div>
        </div>
      </div>
    </section>
  );
}
