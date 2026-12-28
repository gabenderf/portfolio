import { useEffect, useState, type RefObject } from "react";

/** Vira true quando o elemento chega perto da tela, e assim fica: serve para montar o que é pesado só na hora. */
export function useNear(ref: RefObject<Element | null>, margin = "400px 0px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, near, margin]);
  return near;
}
