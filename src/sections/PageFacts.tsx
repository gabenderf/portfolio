import { useEffect, useRef, useState } from "react";
import { useNear } from "../ui/useNear";

interface Facts {
  paint: string;
  weight: string;
  files: string;
}

const nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** Mede esta página no navegador de quem está lendo. A demonstração do SaaS fica fora da conta. */
export function PageFacts() {
  const box = useRef<HTMLDivElement>(null);
  const near = useNear(box, "0px");
  const [facts, setFacts] = useState<Facts | null>(null);

  useEffect(() => {
    if (!near) return;
    const own = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((r) => !r.name.includes("/demo/"));
    const page = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    // encodedBodySize vale também para o que veio do cache: é o peso real da página, não o desta visita.
    const bytes = own.reduce((sum, r) => sum + r.encodedBodySize, page?.encodedBodySize ?? 0);
    let paint = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
    const finish = () =>
      setFacts({
        paint: paint ? `${nf.format(paint / 1000)} s` : "sem medida",
        weight: `${nf.format(bytes / 1024)} KB`,
        files: String(own.length + 1),
      });
    let observer: PerformanceObserver | null = null;
    try {
      observer = new PerformanceObserver((list) => {
        paint = Math.max(paint, list.getEntries().at(-1)?.startTime ?? 0);
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
    } catch {
      /* navegador sem LCP: fica a primeira pintura */
    }
    const id = setTimeout(finish, 120);
    return () => {
      clearTimeout(id);
      observer?.disconnect();
    };
  }, [near]);

  return (
    <div className="facts" ref={box}>
      <p>
        <strong>Esta página, medida agora no seu navegador.</strong> Sem biblioteca de componentes, sem fonte de terceiros e sem rastreador. A
        demonstração do SaaS só é baixada quando você chega perto dela, e não entra nesta conta.
      </p>
      <dl>
        <div>
          <dt>Conteúdo na tela em</dt>
          <dd>{facts?.paint ?? "…"}</dd>
        </div>
        <div>
          <dt>Peso da página</dt>
          <dd>{facts?.weight ?? "…"}</dd>
        </div>
        <div>
          <dt>Arquivos</dt>
          <dd>{facts?.files ?? "…"}</dd>
        </div>
      </dl>
    </div>
  );
}
