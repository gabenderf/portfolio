import { useEffect, useLayoutEffect, useRef, useState } from "react";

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

/* ---------- Coordenador global de rolagem + fila serializada de boot ----------
   Impede que múltiplos iframes da SPA Hope (1.5 MB cada, mesma thread principal do navegador)
   iniciem no meio de uma rolagem ou ao mesmo tempo, mantendo a rolagem fluida a 60 fps. */
const scrollWaiters = new Set<() => void>();
let scrollIdleTimer = 0;
let scrolling = false;
let scrollListening = false;

function ensureScrollListener() {
  if (scrollListening || typeof window === "undefined") return;
  scrollListening = true;
  window.addEventListener(
    "scroll",
    () => {
      scrolling = true;
      clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        scrolling = false;
        const list = [...scrollWaiters];
        scrollWaiters.clear();
        for (const fn of list) fn();
      }, 240);
    },
    { passive: true },
  );
}

function whenScrollSettles(cb: () => void): () => void {
  ensureScrollListener();
  if (!scrolling) {
    const id = window.setTimeout(() => {
      if (!scrolling) cb();
      else scrollWaiters.add(cb);
    }, 90);
    return () => {
      clearTimeout(id);
      scrollWaiters.delete(cb);
    };
  }
  scrollWaiters.add(cb);
  return () => {
    scrollWaiters.delete(cb);
  };
}

let bootingIframe = false;
const bootQueue: (() => void)[] = [];
function enqueueBoot(start: () => void): () => void {
  let cancelled = false;
  const run = () => {
    if (cancelled) {
      releaseBoot();
      return;
    }
    bootingIframe = true;
    start();
  };
  if (!bootingIframe) {
    run();
  } else {
    bootQueue.push(run);
  }
  return () => {
    cancelled = true;
    const idx = bootQueue.indexOf(run);
    if (idx >= 0) bootQueue.splice(idx, 1);
  };
}
function releaseBoot() {
  bootingIframe = false;
  const next = bootQueue.shift();
  if (next) next();
}

interface Props {
  /** caminho dentro do demo do Hope SaaS, sem barra inicial (ex.: "expedicao/previsao"). */
  path?: string;
  /** URL completa de outra página de demonstração (ex.: as extensões em public/demo/ext). Tem prioridade sobre `path`. */
  src?: string;
  title: string;
  /** largura "de desktop" em que o app é desenhado antes de ser reduzido para caber. */
  desktopWidth?: number;
  /** Chamado com o documento do iframe (mesma origem) quando ele termina de carregar ou trocar de rota. */
  onReady?: (doc: Document) => void;
  /** Dentro do Visor modal, monta imediatamente sem aguardar proximidade na rolagem. */
  inVisor?: boolean;
}

/** Navega dentro de um iframe Hope SaaS já carregado via History API (evita destruir e reiniciar a SPA). */
function navigateHopeIframe(iframe: HTMLIFrameElement, targetUrl: string): boolean {
  try {
    const win = iframe.contentWindow;
    if (!win) return false;
    const target = new URL(targetUrl, window.location.origin);
    if (win.location.pathname !== target.pathname || win.location.search !== target.search) {
      win.history.pushState(null, "", target.pathname + target.search + target.hash);
      const PopEvent = (win as Window & typeof globalThis).PopStateEvent ?? PopStateEvent;
      win.dispatchEvent(new PopEvent("popstate"));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * O app real rodando num iframe.
 * - Só monta quando o card está visível e a rolagem estabilizou (ou imediatamente no Visor / ao interagir).
 * - Serializa o boot dos iframes para nunca congestionar a main thread.
 * - Para rotas do Hope SaaS, mantém o mesmo iframe vivo ao trocar de aba e navega pela History API.
 */
export function LiveDemo({ path = "", src, title, desktopWidth = 1200, onReady, inVisor = false }: Props) {
  const isHopeSpa = !src;
  const url = src ?? `${HOPE_DEMO_BASE}${path}`;
  const box = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [shouldMount, setShouldMount] = useState(inVisor);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  const initialSrcRef = useRef(url);
  const spaBootedRef = useRef(false);
  const latestUrlRef = useRef(url);
  const onReadyRef = useRef(onReady);
  const ownsSlotRef = useRef(false);
  latestUrlRef.current = url;
  onReadyRef.current = onReady;

  if (!isHopeSpa) {
    initialSrcRef.current = url;
  }

  useEffect(() => {
    if (isHopeSpa) seedHopeSession(path);
  }, [isHopeSpa, path]);

  useEffect(() => {
    if (shouldMount) return;
    const el = box.current;
    if (!el) return;

    let visible = false;
    let cancelScrollWait: (() => void) | null = null;
    let cancelQueue: (() => void) | null = null;
    let safetyTimer = 0;

    const mountNow = () => {
      cancelScrollWait?.();
      cancelScrollWait = null;
      cancelQueue?.();
      cancelQueue = null;
      setShouldMount(true);
    };

    const requestMount = () => {
      if (cancelQueue) return;
      cancelQueue = enqueueBoot(() => {
        ownsSlotRef.current = true;
        setShouldMount(true);
        safetyTimer = window.setTimeout(() => {
          if (ownsSlotRef.current) {
            ownsSlotRef.current = false;
            releaseBoot();
          }
        }, 1800);
      });
    };

    const card = el.closest(".project") ?? el;
    // Só fura a fila de rolagem em interação explícita (clique/toque/foco), nunca em pointerenter passivo ao rolar.
    card.addEventListener("pointerdown", mountNow, { passive: true, once: true });
    card.addEventListener("focusin", mountNow, { passive: true, once: true });

    if (typeof IntersectionObserver === "undefined") {
      mountNow();
      return () => {
        card.removeEventListener("pointerdown", mountNow);
        card.removeEventListener("focusin", mountNow);
      };
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          cancelScrollWait?.();
          cancelScrollWait = whenScrollSettles(() => {
            if (visible) requestMount();
          });
        } else {
          cancelScrollWait?.();
          cancelScrollWait = null;
        }
      },
      { rootMargin: "120px 0px", threshold: 0.01 },
    );
    io.observe(el);

    return () => {
      clearTimeout(safetyTimer);
      cancelScrollWait?.();
      cancelQueue?.();
      io.disconnect();
      card.removeEventListener("pointerdown", mountNow);
      card.removeEventListener("focusin", mountNow);
    };
  }, [shouldMount]);

  useEffect(
    () => () => {
      if (ownsSlotRef.current) {
        ownsSlotRef.current = false;
        releaseBoot();
      }
    },
    [],
  );

  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      setSize((prev) => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!isHopeSpa || !spaBootedRef.current) return;
    const iframe = iframeRef.current;
    if (!iframe) return;
    seedHopeSession(path);
    if (navigateHopeIframe(iframe, url)) {
      setLoadedUrl(url);
      const doc = iframe.contentDocument;
      if (onReadyRef.current && doc) onReadyRef.current(doc);
    } else {
      initialSrcRef.current = url;
      spaBootedRef.current = false;
      iframe.src = url;
    }
  }, [isHopeSpa, path, url]);

  const loaded = loadedUrl === url;

  const virtualW = size ? (size.w < 640 && !src ? 390 : Math.max(size.w, desktopWidth)) : desktopWidth;
  const scale = size ? size.w / virtualW : 1;
  const virtualH = size ? size.h / scale : 800;

  return (
    <div className="live-demo" ref={box} data-loaded={loaded || undefined}>
      {shouldMount && size ? (
        <iframe
          ref={iframeRef}
          key={isHopeSpa ? "hope-spa" : url}
          src={isHopeSpa ? initialSrcRef.current : url}
          title={title}
          onLoad={(e) => {
            if (ownsSlotRef.current) {
              ownsSlotRef.current = false;
              releaseBoot();
            }
            const iframe = e.currentTarget;
            if (isHopeSpa) {
              spaBootedRef.current = true;
              const target = latestUrlRef.current;
              if (target !== initialSrcRef.current) {
                navigateHopeIframe(iframe, target);
              }
              setLoadedUrl(target);
            } else {
              setLoadedUrl(url);
            }
            const doc = iframe.contentDocument;
            if (onReadyRef.current && doc) onReadyRef.current(doc);
          }}
          style={{ width: virtualW, height: virtualH, transform: `scale(${scale})` }}
        />
      ) : null}
      {!loaded ? <div className="live-demo__loading">Carregando o sistema…</div> : null}
    </div>
  );
}
