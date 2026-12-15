import { useLayoutEffect, useRef, useState } from "react";

/** Raiz do build demo do Hope SaaS (gerado por `npm run build:hope-demo` em public/demo/hope). */
export const HOPE_DEMO_BASE = `${import.meta.env.BASE_URL}demo/hope/`;

/** Sessão demo do Hope SaaS: mesma chave que src/auth/demo.ts lê no app. Iframe de mesma origem compartilha o sessionStorage da aba. */
const SESSION_KEY = "hope.demo.sessao";

/**
 * Entra como administrador: é o único perfil do demo com os três módulos (a Conciliação só abre para ele).
 * Sessão de outro perfil (de uma visita anterior, quando o padrão era a liderança) é trocada na hora
 * em que a tela pedida for da Conciliação; nas outras, o perfil escolhido pela pessoa fica.
 */
export function seedHopeSession(path = "") {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const role = raw ? (JSON.parse(raw) as { role?: string }).role : null;
    if (!role || (role !== "admin" && path.startsWith("conciliacao"))) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role: "admin" }));
    }
  } catch {
    /* sem storage: o app abre na tela de escolha de perfil, que também funciona */
  }
}

interface Props {
  /** caminho dentro do demo do Hope SaaS, sem barra inicial (ex.: "expedicao/previsao"). */
  path?: string;
  /** URL completa de outra página de demonstração (ex.: as extensões em public/demo/ext). Tem prioridade sobre `path`. */
  src?: string;
  title: string;
  /** largura "de desktop" em que o app é desenhado antes de ser reduzido para caber. */
  desktopWidth?: number;
  /** Chamado com o documento do iframe (mesma origem) quando ele termina de carregar. */
  onReady?: (doc: Document) => void;
}

/**
 * O app real rodando num iframe. Em telas largas ele é desenhado a `desktopWidth` px e
 * reduzido por transform para caber na moldura; em telas estreitas usa o layout mobile do próprio app.
 */
export function LiveDemo({ path = "", src, title, desktopWidth = 1200, onReady }: Props) {
  const url = src ?? `${HOPE_DEMO_BASE}${path}`;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const loaded = loadedPath === url;

  useLayoutEffect(() => {
    if (!src) seedHopeSession(path);
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [src, path]);

  // O Hope SaaS tem layout mobile próprio; as páginas das extensões são sempre desenhadas em desktopWidth.
  const virtualW = size ? (size.w < 640 && !src ? 390 : Math.max(size.w, desktopWidth)) : desktopWidth;
  const scale = size ? size.w / virtualW : 1;
  const virtualH = size ? size.h / scale : 800;

  return (
    <div className="live-demo" ref={box} data-loaded={loaded || undefined}>
      {size ? (
        <iframe
          key={url}
          src={url}
          title={title}
          loading="lazy"
          onLoad={(e) => {
            setLoadedPath(url);
            const doc = e.currentTarget.contentDocument;
            if (onReady && doc) onReady(doc);
          }}
          style={{ width: virtualW, height: virtualH, transform: `scale(${scale})` }}
        />
      ) : null}
      {!loaded ? <div className="live-demo__loading">Carregando o sistema…</div> : null}
    </div>
  );
}
