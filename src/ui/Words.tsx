import { Fragment, useEffect, useRef, type CSSProperties } from "react";

let sharedObserver: IntersectionObserver | null = null;
function getObserver(): IntersectionObserver {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.in = "";
          sharedObserver!.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
  }
  return sharedObserver;
}

/** Título que sobe palavra por palavra quando entra na tela, na ordem de leitura. */
export function Words({ text }: { text: string }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current;
    // Na abertura a animação é só CSS (@keyframes sobe): não precisa de IntersectionObserver.
    if (!el || el.closest(".hero")) return;
    const io = getObserver();
    io.observe(el);
    return () => io.unobserve(el);
  }, []);
  return (
    <span className="words" ref={box}>
      {text.split(" ").map((w, i) => (
        <Fragment key={i}>
          {i ? " " : ""}
          <span className="words__w">
            <span style={{ "--i": i } as CSSProperties}>{w}</span>
          </span>
        </Fragment>
      ))}
    </span>
  );
}
