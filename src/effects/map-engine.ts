import { EDGES, type NodeId } from "../content/site";
import { css, onEdge, ramp, rgb, sprite, type Rgb } from "./beams";

/** Velocidade da luz na fibra (px/s), tempo contornando um bloco e intervalo entre uma leva e outra (s). */
const SPEED = 430;
const AROUND = 0.55;
const EVERY = 2.7;
const TAIL = 130;
const GLOW = 26;
/** Folga das telas em volta do mapa, para o brilho não ser cortado na beirada (igual ao inset em map.css). */
const MARGIN = 32;

type Point = [number, number];
type Node = { id: NodeId; el: HTMLElement; x: number; y: number; w: number; h: number; start: number; from: number };
type Wire = { a: Node; b: Node; points: Point[]; length: number; lit: boolean };

export interface MapEngine {
  route: (path: NodeId[]) => void;
  stop: () => void;
}

function curve(a: Node, b: Node): Point[] {
  const across = b.x >= a.x + a.w;
  let p0: Point, p1: Point, c0: Point, c1: Point;
  if (across) {
    p0 = [a.x + a.w, a.y + a.h / 2];
    p1 = [b.x, b.y + b.h / 2];
    const m = (p0[0] + p1[0]) / 2;
    c0 = [m, p0[1]];
    c1 = [m, p1[1]];
  } else {
    // Um acima do outro: sai pela face voltada para o destino.
    const down = b.y > a.y;
    p0 = [a.x + a.w / 2, down ? a.y + a.h : a.y];
    p1 = [Math.min(b.x + b.w - 24, Math.max(b.x + 24, p0[0])), down ? b.y : b.y + b.h];
    const m = (p0[1] + p1[1]) / 2;
    c0 = [p0[0], m];
    c1 = [p1[0], m];
  }
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * c0[k] + 3 * u * t * t * c1[k] + t * t * t * p1[k]) as Point;
  });
}
const measure = (p: Point[]) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
/** Ponto a uma distância `d` do começo da fibra. */
function along(w: Wire, d: number): Point {
  let left = Math.max(0, Math.min(w.length, d));
  for (let i = 1; i < w.points.length; i++) {
    const [a, b] = [w.points[i - 1], w.points[i]];
    const step = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= step || i === w.points.length - 1) return [a[0] + ((b[0] - a[0]) * left) / (step || 1), a[1] + ((b[1] - a[1]) * left) / (step || 1)];
    left -= step;
  }
  return w.points[0];
}

/**
 * Fibras e luz do mapa. A tela de baixo guarda os tubos e só é refeita quando a rota, o tamanho ou o tema mudam;
 * a de cima desenha a luz, 30 vezes por segundo, e apenas com o mapa à vista.
 */
export function startMap(box: HTMLElement): MapEngine | null {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [tubes, light] = ["map__tubes", "map__light"].map((name) => {
    const c = document.createElement("canvas");
    c.className = name;
    box.append(c);
    return c;
  });
  const back = tubes.getContext("2d");
  const ctx = light.getContext("2d");
  if (!back || !ctx) return null;

  let path = new Set<NodeId>();
  let nodes = new Map<NodeId, Node>();
  let wires: Wire[] = [];
  let size: Point = [0, 0];
  let radius = 12;
  let colors: Rgb[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let end: Node | null = null;
  let t0 = 0;
  let last = 0;
  let frame = 0;
  let seen = false;
  let beat = -1;

  /** A luz passa por trás dos blocos que estiverem no caminho. */
  const aroundNodes = (c: CanvasRenderingContext2D) => {
    c.beginPath();
    c.rect(-40, -40, size[0] + 80, size[1] + 80);
    nodes.forEach((n) => c.roundRect(n.x, n.y, n.w, n.h, radius));
    c.clip("evenodd");
  };

  const build = () => {
    size = [box.clientWidth, box.clientHeight];
    if (!size[0]) return;
    radius = parseFloat(getComputedStyle(box.querySelector(".map__node")!).borderTopLeftRadius) || 12;
    nodes = new Map();
    box.querySelectorAll<HTMLElement>(".map__node").forEach((el) => {
      if (!el.offsetWidth) return;
      const id = el.dataset.id as NodeId;
      nodes.set(id, { id, el, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, start: 0, from: 0 });
    });
    wires = EDGES.flatMap(([a, b]) => {
      const [na, nb] = [nodes.get(a), nodes.get(b)];
      if (!na || !nb) return [];
      const points = curve(na, nb);
      return [{ a: na, b: nb, points, length: measure(points), lit: path.has(a) && path.has(b) }];
    });
    // Na origem a luz nasce à esquerda e sai pela direita.
    nodes.forEach((n) => (n.from = edgeAt(n, [n.x, n.y + n.h / 2])));
    // Hora em que a luz chega a cada bloco. EDGES já vem da origem para o destino.
    end = null;
    for (const w of wires) {
      if (!w.lit) continue;
      const arrive = w.a.start + AROUND + w.length / SPEED;
      if (arrive > w.b.start) {
        w.b.start = arrive;
        w.b.from = edgeAt(w.b, w.points[w.points.length - 1]);
      }
      if (!end || w.b.start > end.start) end = w.b;
    }

    const style = getComputedStyle(box);
    const read = (v: string) => style.getPropertyValue(v).trim();
    const tones = ["--f2", "--f3", "--f4"].map((v) => rgb(read(v)));
    colors = ramp(tones);
    sprites = colors.filter((_, i) => i % 4 === 0).map((c) => sprite(c, GLOW));

    const dpr = Math.min(devicePixelRatio, 2);
    for (const [c, x] of [[tubes, back], [light, ctx]] as const) {
      c.width = Math.round((size[0] + 2 * MARGIN) * dpr);
      c.height = Math.round((size[1] + 2 * MARGIN) * dpr);
      x.setTransform(dpr, 0, 0, dpr, MARGIN * dpr, MARGIN * dpr);
      // Na luz, pontas retas: as redondas se sobrepõem nas emendas e formam um pontilhado.
      x.lineCap = c === light ? "butt" : "round";
      x.lineJoin = "round";
    }
    // Os tubos: vidro por fora, fio por dentro. No caminho aceso o fio esquenta da origem até o destino.
    const tall = size[1] > size[0];
    const heat = back.createLinearGradient(0, 0, tall ? 0 : size[0], tall ? size[1] : 0);
    tones.forEach((c, i) => heat.addColorStop(i / 2, css(c)));
    const line = (w: Wire, width: number, color: string | CanvasGradient) => {
      back.lineWidth = width;
      back.strokeStyle = color;
      back.beginPath();
      w.points.forEach(([x, y]) => back.lineTo(x, y));
      back.stroke();
    };
    back.save();
    aroundNodes(back);
    for (const w of [...wires].sort((a, b) => Number(a.lit) - Number(b.lit))) {
      line(w, w.lit ? 11 : 7, `rgb(${read("--sombra")} / ${w.lit ? 0.16 : 0.09})`);
      line(w, w.lit ? 9 : 5.5, read(w.lit ? "--tubo-aceso" : "--tubo"));
      line(w, w.lit ? 2.5 : 1, w.lit ? heat : read("--fio"));
    }
    back.restore();
  };

  /** Posição, na borda do bloco, mais próxima de um ponto. */
  const edgeAt = (n: Node, p: Point) => {
    const total = perimeter(n);
    let best = 0;
    let near = Infinity;
    for (let s = 0; s < total; s += 4) {
      const [x, y] = onEdge(s, n.w, n.h, radius);
      const d = (x + n.x - p[0]) ** 2 + (y + n.y - p[1]) ** 2;
      if (d < near) [near, best] = [d, s];
    }
    return best;
  };
  const perimeter = (n: Node) => 2 * (n.w + n.h) - 8 * radius + 2 * Math.PI * radius;

  /** Um cometa: `at` devolve o ponto a certa distância da cabeça, ou nada quando sai do trajeto. */
  const comet = (at: (back: number) => Point | null, tail: number, width: number, glow: number, fade = 1) => {
    const n = colors.length;
    let prev = at(tail);
    for (let i = 1; i <= n; i++) {
      const p = at(tail * (1 - i / n));
      const k = i / n;
      if (p && prev) {
        if (glow) {
          ctx.globalAlpha = glow * k * k * fade;
          ctx.drawImage(sprites[(i - 1) >> 2], p[0] - GLOW, p[1] - GLOW);
        }
        ctx.globalAlpha = k * fade;
        ctx.strokeStyle = css(colors[i - 1]);
        ctx.lineWidth = width * (0.45 + 0.55 * k);
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(p[0], p[1]);
        ctx.stroke();
      }
      prev = p;
    }
  };

  const draw = (now: number) => {
    ctx.clearRect(-MARGIN, -MARGIN, size[0] + 2 * MARGIN, size[1] + 2 * MARGIN);
    if (!end) return;
    const t = (now - t0) / 1000;
    const whole = end.start + AROUND + 1.6;
    for (let wave = Math.max(0, Math.ceil((t - whole) / EVERY)); wave * EVERY <= t; wave++) {
      const u = t - wave * EVERY;
      ctx.save();
      aroundNodes(ctx);
      for (const w of wires) {
        if (!w.lit) continue;
        const head = (u - w.a.start - AROUND) * SPEED;
        if (head < 0 || head > w.length + TAIL) continue;
        comet((b) => (head - b < 0 || head - b > w.length ? null : along(w, head - b)), TAIL, 5, 0.2);
      }
      ctx.restore();
      nodes.forEach((n) => {
        // O destino já é fogo: em vez do contorno, ele pulsa quando a luz chega.
        if (!path.has(n.id) || n === end) return;
        const since = u - n.start;
        if (since < 0) return;
        const half = perimeter(n) / 2;
        const run = Math.min(1, since / AROUND);
        const fade = Math.exp(-Math.max(0, since - AROUND) * 3.2);
        if (fade < 0.03) return;
        // A luz se divide na chegada, contorna o bloco pelos dois lados e se encontra na saída.
        const enter = n.from;
        for (const way of [1, -1]) {
          comet((b) => {
            const s = run * half - b;
            if (s < 0) return null;
            const [x, y] = onEdge(enter + way * s, n.w, n.h, radius);
            return [x + n.x, y + n.y];
          }, half, 2.5, 0.13, fade);
        }
      });
      if (u >= end.start && wave > beat) {
        beat = wave;
        end.el.animate({ scale: [1, 1.045, 1], filter: ["brightness(1)", "brightness(1.14)", "brightness(1)"] }, { duration: 620, easing: "ease-out" });
      }
    }
    ctx.globalAlpha = 1;
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (now - last < 30) return;
    last = now;
    draw(now);
  };
  const restart = () => {
    t0 = performance.now();
    beat = -1;
  };
  const play = () => {
    cancelAnimationFrame(frame);
    if (seen && !still) frame = requestAnimationFrame(loop);
  };

  const resized = new ResizeObserver(build);
  resized.observe(box);
  const visible = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) restart();
    seen = e.isIntersecting;
    play();
  });
  visible.observe(box);
  const theme = new MutationObserver(build);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  // A largura dos textos muda quando a fonte chega.
  document.fonts?.ready.then(() => size[0] && build());

  return {
    route: (next) => {
      path = new Set(next);
      // Antes da primeira medida quem monta é o ResizeObserver, quando a seção entra na página.
      if (size[0]) build();
      restart();
    },
    stop: () => {
      cancelAnimationFrame(frame);
      [resized, visible, theme].forEach((o) => o.disconnect());
      tubes.remove();
      light.remove();
    },
  };
}
