import { Component, lazy, Suspense, useRef, type ComponentType, type ReactNode } from "react";
import type { SimId } from "../content/site";
import { useReducedMotion } from "../lib/useReducedMotion";
import { useNear } from "../ui/useNear";
import type { ScreenProps } from "./types";

const page = (file: string, title: string) =>
  function ExtensionPage() {
    return <iframe className="sim__page" src={`/demo/ext/bancada/${file}`} title={title} />;
  };

const SIMS: Record<SimId, ComponentType<ScreenProps>> = {
  painel: page("painel.html", "Extensão das bancadas: painel do operador"),
  popup: page("popup.html", "Extensão das bancadas: pareamento"),
  fluxo: lazy(() => import("./gateway/FluxoScreen").then((m) => ({ default: m.FluxoScreen }))),
  antes: lazy(() => import("./gateway/AntesScreen").then((m) => ({ default: m.AntesScreen }))),
  simulador: lazy(() => import("./previsao/SimuladorScreen").then((m) => ({ default: m.SimuladorScreen }))),
  falhas: lazy(() => import("./previsao/FalhasScreen").then((m) => ({ default: m.FalhasScreen }))),
};

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="sim__wait">Esta tela não abriu. Recarregue a página para tentar de novo.</p> : this.props.children;
  }
}

/** Moldura das demonstrações dos serviços. Cada tela só é baixada quando a moldura chega perto da área visível. */
export function SimFrame({ id }: { id: SimId }) {
  const box = useRef<HTMLDivElement>(null);
  const near = useNear(box);
  const reduceMotion = useReducedMotion();
  const Screen = SIMS[id];
  const wait = <p className="sim__wait">Abrindo</p>;
  return (
    <div className="simbox" ref={box} data-sim={id}>
      {near ? (
        <Guard key={id}>
          <Suspense fallback={wait}>
            <Screen reduceMotion={reduceMotion} />
          </Suspense>
        </Guard>
      ) : (
        wait
      )}
    </div>
  );
}
