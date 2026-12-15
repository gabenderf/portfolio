import { Component, Suspense, useEffect, useRef, useState, type ErrorInfo, type ReactNode } from "react";
import type { Project, Screen } from "../projects/types";
import { useToast } from "../chrome/Toast";
import { useReducedMotion } from "../lib/useReducedMotion";
import { LiveDemo } from "./LiveDemo";

class ScreenErrorBoundary extends Component<{ where: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[Portfolio] Erro ao renderizar ${this.props.where}`, error, info.componentStack);
  }
  render() {
    if (this.state.failed) return <div className="mock-error">Não foi possível carregar esta tela</div>;
    return this.props.children;
  }
}

interface Props {
  project: Project;
  screen: Screen;
  inVisor: boolean;
  go: (screenId: string) => void;
}

/**
 * Monta telas interativas sob demanda no cliente (evita suspensão no SSR / React #419
 * e evita baixar chunks de telas abaixo da dobra antes da rolagem).
 */
function LazyScreenMount({ screen, inVisor, go }: Omit<Props, "project">) {
  const toast = useToast();
  const reduceMotion = useReducedMotion();
  const markerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(inVisor);

  useEffect(() => {
    if (ready) return;
    const el = markerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setReady(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          setReady(true);
        }
      },
      { rootMargin: "450px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready]);

  if (!ready) {
    return (
      <div ref={markerRef} className="mock-error">
        Carregando
      </div>
    );
  }

  const { Component: Tela } = screen;
  return (
    <Suspense fallback={<div className="mock-error">Carregando</div>}>
      <div className="screen-root">
        <Tela inVisor={inVisor} reduceMotion={reduceMotion} toast={toast} go={go} />
      </div>
    </Suspense>
  );
}

/** Renderiza uma tela dentro de error boundary + Suspense. A key por tela reinicia estado ao trocar de aba,
 *  exceto quando o projeto alterna entre rotas do mesmo iframe Hope SaaS (navegação instantânea na SPA). */
export function ScreenHost({ project, screen, inVisor, go }: Props) {
  if (screen.hopeDemo) {
    return (
      <ScreenErrorBoundary key={`${project.id}/__hope-demo`} where={`${project.id}/${screen.id}`}>
        <div className="screen-root">
          <LiveDemo
            path={screen.hopeDemo.path}
            title={screen.hopeDemo.title}
            onReady={screen.hopeDemo.onReady}
            inVisor={inVisor}
          />
        </div>
      </ScreenErrorBoundary>
    );
  }

  return (
    <ScreenErrorBoundary key={`${project.id}/${screen.id}`} where={`${project.id}/${screen.id}`}>
      <LazyScreenMount screen={screen} inVisor={inVisor} go={go} />
    </ScreenErrorBoundary>
  );
}
