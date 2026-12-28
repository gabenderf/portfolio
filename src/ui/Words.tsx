import { useEffect, useRef, type CSSProperties } from "react";

/** Título que sobe palavra por palavra quando entra na tela, na ordem de leitura. */
export function Words({ text }: { text: string }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.in = "";
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <span className="words" ref={box}>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          {i ? " " : ""}
          <span className="words__w">
            <span style={{ "--i": i } as CSSProperties}>{w}</span>
          </span>
        </span>
      ))}
    </span>
  );
}
