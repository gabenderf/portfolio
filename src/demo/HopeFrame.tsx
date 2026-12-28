import { useEffect, useLayoutEffect, useRef, useState } from "react";
import skin from "./hope-cores.css?raw";
import { fillSampleInvoice } from "./sampleInvoice";

export const HOPE_BASE = "/demo/hope/";
const SESSION_KEY = "hope.demo.sessao";

/** Entra como administrador, o único perfil da demonstração com todos os módulos. */
export function seedSession() {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role: "admin" }));
  } catch {
    /* sem storage: o app abre na escolha de perfil, que também funciona */
  }
}

const routeOf = (win: Window) => win.location.pathname.slice(HOPE_BASE.length).replace(/\/$/, "");

interface Props {
  path: string;
  title: string;
  active: boolean;
  /** A pessoa mudou de tela por dentro do sistema. */
  onNavigate: (path: string) => void;
}

/**
 * O SaaS Hope de verdade, num iframe que nunca é recriado: trocar de tela é uma troca de rota dentro
 * do app (sem baixar nem iniciar nada de novo). O app é desenhado em largura de computador e reduzido
 * para caber; em tela de celular, usa o próprio leiaute de celular.
 */
export function HopeFrame({ path, title, active, onNavigate }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(false);
  const [firstUrl, setFirstUrl] = useState<string | null>(null);
  const navigate = useRef(onNavigate);
  const wanted = useRef(path);
  navigate.current = onNavigate;
  wanted.current = path;

  useEffect(() => {
    if (!active || firstUrl) return;
    seedSession();
    setFirstUrl(HOPE_BASE + wanted.current);
  }, [active, firstUrl]);

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width && height) setSize({ w: width, h: height });
    });
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const go = (target: string) => {
    const win = frame.current?.contentWindow as (Window & typeof globalThis) | null | undefined;
    if (!win) return;
    if (routeOf(win) !== target) {
      // replaceState: a troca de tela não enche o botão voltar do navegador
      win.history.replaceState(null, "", HOPE_BASE + target);
      win.dispatchEvent(new win.PopStateEvent("popstate"));
    }
    if (target === "etiquetas") fillSampleInvoice(win.document);
  };

  useEffect(() => {
    if (ready) go(path);
  }, [ready, path]);

  const onLoad = () => {
    const win = frame.current?.contentWindow;
    if (!win) return;
    // As cores do portfólio entram por cima das variáveis do sistema; "Nova aba" mostra as originais.
    win.document.head.append(Object.assign(win.document.createElement("style"), { textContent: skin }));
    const report = () => {
      const route = routeOf(win);
      if (route !== wanted.current) navigate.current(route);
    };
    // Escuta a navegação do próprio app, para o menu do portfólio acompanhar.
    for (const method of ["pushState", "replaceState"] as const) {
      const original = win.history[method].bind(win.history);
      win.history[method] = (...args: Parameters<History["pushState"]>) => {
        original(...args);
        queueMicrotask(report);
      };
    }
    setReady(true);
  };

  const phone = size.w > 0 && size.w < 640;
  const virtual = phone ? size.w : Math.max(size.w, 1280);
  const scale = size.w ? size.w / virtual : 1;

  return (
    <div className="hope" ref={box} data-ready={ready || undefined}>
      {firstUrl && size.w ? (
        <iframe
          ref={frame}
          src={firstUrl}
          title={title}
          onLoad={onLoad}
          style={{ width: virtual, height: size.h / scale, transform: scale === 1 ? undefined : `scale(${scale})` }}
        />
      ) : null}
      {ready ? null : <p className="hope__wait">Abrindo o sistema</p>}
    </div>
  );
}
