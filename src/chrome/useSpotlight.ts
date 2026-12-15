import { useEffect } from "react";
import { waveState } from "./waveState";

interface Edges {
  root: HTMLSpanElement;
  top: HTMLSpanElement;
  bottom: HTMLSpanElement;
  left: HTMLSpanElement;
  right: HTMLSpanElement;
  topOn: boolean;
  bottomOn: boolean;
  leftOn: boolean;
  rightOn: boolean;
}

interface Entry {
  el: HTMLElement;
  edges: Edges | null;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  radius: number;
  reach: number;
}

const GLOW_HALF = 180;

/**
 * Spotlight global 100% acelerado na GPU (0 ms Layout, 0 ms Paint):
 * - Em vez de mask-composite sobre 1.300.000 px ou gradiente SVG com reflow,
 *   desenha o brilho especular de 1 px nas 4 arestas do card com faixas de 1 px
 *   movidas exclusivamente via `transform: translate3d(...)` + `opacity`.
 * - Só cria/atualiza os 0–2 cards próximos ao cursor e visíveis na viewport.
 */
export function useSpotlight() {
  useEffect(() => {
    let entries: Entry[] = [];
    const active = new Set<Entry>();
    let listDirty = true;
    let rectsDirty = true;
    let pointerX = -9999;
    let pointerY = -9999;
    let hasPointer = false;
    let raf = 0;

    const ensureEdges = (entry: Entry): Edges => {
      if (entry.edges && entry.edges.root.isConnected) return entry.edges;
      const root = document.createElement("span");
      root.className = "spotlight__fx";
      root.setAttribute("aria-hidden", "true");

      const makeEdge = (cls: string) => {
        const track = document.createElement("span");
        track.className = `spotlight__edge spotlight__edge--${cls}`;
        const bar = document.createElement("span");
        bar.className = "spotlight__bar";
        track.appendChild(bar);
        root.appendChild(track);
        return bar;
      };

      const edges: Edges = {
        root,
        top: makeEdge("t"),
        bottom: makeEdge("b"),
        left: makeEdge("l"),
        right: makeEdge("r"),
        topOn: false,
        bottomOn: false,
        leftOn: false,
        rightOn: false,
      };
      entry.el.appendChild(root);
      entry.edges = edges;
      return edges;
    };

    const refresh = () => {
      if (listDirty) {
        const nodes = document.querySelectorAll<HTMLElement>(".spotlight");
        const existingMap = new Map(entries.map((e) => [e.el, e]));
        entries = Array.from(nodes, (el) => {
          const prev = existingMap.get(el);
          return (
            prev ?? {
              el,
              edges: null,
              left: 0,
              top: 0,
              right: 0,
              bottom: 0,
              width: 0,
              height: 0,
              radius: 260,
              reach: 280,
            }
          );
        });
        listDirty = false;
        rectsDirty = true;
      }
      if (rectsDirty) {
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          const r = e.el.getBoundingClientRect();
          e.left = r.left;
          e.top = r.top;
          e.right = r.right;
          e.bottom = r.bottom;
          e.width = r.width;
          e.height = r.height;
          const radius = Math.max(160, Math.min(420, Math.sqrt(r.width * r.width + r.height * r.height) * 0.42));
          e.radius = radius;
          e.reach = radius + 24;
        }
        rectsDirty = false;
      }
    };

    const hideEdges = (ed: Edges) => {
      if (ed.topOn) { ed.top.style.opacity = "0"; ed.topOn = false; }
      if (ed.bottomOn) { ed.bottom.style.opacity = "0"; ed.bottomOn = false; }
      if (ed.leftOn) { ed.left.style.opacity = "0"; ed.leftOn = false; }
      if (ed.rightOn) { ed.right.style.opacity = "0"; ed.rightOn = false; }
    };

    const paint = () => {
      raf = 0;
      if (!hasPointer) return;
      if (listDirty || rectsDirty) refresh();

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const baseOp = waveState.spotOn ? 0.55 + waveState.energy * 0.45 : 0;
      const nextActive = new Set<Entry>();

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        if (e.bottom < -e.reach || e.top > vh + e.reach || e.right < -e.reach || e.left > vw + e.reach) continue;
        if (e.width <= 1 || e.height <= 1) continue;
        if (
          pointerX < e.left - e.reach ||
          pointerX > e.right + e.reach ||
          pointerY < e.top - e.reach ||
          pointerY > e.bottom + e.reach
        ) {
          continue;
        }

        const mx = pointerX - e.left;
        const my = pointerY - e.top;
        const invR = 1 / e.radius;
        const dTop = Math.abs(my);
        const dBot = Math.abs(e.height - my);
        const dLeft = Math.abs(mx);
        const dRight = Math.abs(e.width - mx);

        const anyEdge = dTop < e.radius || dBot < e.radius || dLeft < e.radius || dRight < e.radius;
        if (!anyEdge) continue;

        const ed = ensureEdges(e);

        if (dTop < e.radius) {
          const w = 1 - dTop * invR;
          ed.top.style.transform = `translate3d(${(mx - GLOW_HALF).toFixed(1)}px,0,0)`;
          ed.top.style.opacity = (baseOp * w * w).toFixed(3);
          ed.topOn = true;
        } else if (ed.topOn) {
          ed.top.style.opacity = "0";
          ed.topOn = false;
        }

        if (dBot < e.radius) {
          const w = 1 - dBot * invR;
          ed.bottom.style.transform = `translate3d(${(mx - GLOW_HALF).toFixed(1)}px,0,0)`;
          ed.bottom.style.opacity = (baseOp * w * w).toFixed(3);
          ed.bottomOn = true;
        } else if (ed.bottomOn) {
          ed.bottom.style.opacity = "0";
          ed.bottomOn = false;
        }

        if (dLeft < e.radius) {
          const w = 1 - dLeft * invR;
          ed.left.style.transform = `translate3d(0,${(my - GLOW_HALF).toFixed(1)}px,0)`;
          ed.left.style.opacity = (baseOp * w * w).toFixed(3);
          ed.leftOn = true;
        } else if (ed.leftOn) {
          ed.left.style.opacity = "0";
          ed.leftOn = false;
        }

        if (dRight < e.radius) {
          const w = 1 - dRight * invR;
          ed.right.style.transform = `translate3d(0,${(my - GLOW_HALF).toFixed(1)}px,0)`;
          ed.right.style.opacity = (baseOp * w * w).toFixed(3);
          ed.rightOn = true;
        } else if (ed.rightOn) {
          ed.right.style.opacity = "0";
          ed.rightOn = false;
        }

        nextActive.add(e);
      }

      active.forEach((e) => {
        if (!nextActive.has(e) && e.edges) {
          hideEdges(e.edges);
        }
      });
      active.clear();
      nextActive.forEach((e) => active.add(e));
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };

    let scrollTimer = 0;
    const onMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      hasPointer = true;
      waveState.spotOn = true;
      schedule();
    };
    const markRects = () => {
      rectsDirty = true;
      if (active.size) {
        clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(schedule, 160);
      }
    };
    const markList = () => {
      listDirty = true;
      rectsDirty = true;
      if (hasPointer) schedule();
    };

    waveState.notify = () => {
      if (active.size) schedule();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", markRects, { passive: true });
    document.addEventListener("scroll", markRects, { passive: true, capture: true });
    window.addEventListener("portfolio:visor", markList);
    window.addEventListener("portfolio:content-ready", markList);

    return () => {
      waveState.notify = null;
      cancelAnimationFrame(raf);
      clearTimeout(scrollTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", markRects);
      document.removeEventListener("scroll", markRects, true);
      window.removeEventListener("portfolio:visor", markList);
      window.removeEventListener("portfolio:content-ready", markList);
    };
  }, []);
}
