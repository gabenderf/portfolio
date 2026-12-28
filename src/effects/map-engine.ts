import { EDGES, type NodeId } from "../content/site";
import { subscribeTick } from "../lib/ticker";
import { buildEdgeLut, css, onEdge, ramp, rgb, sprite, type Rgb } from "./beams";

/** Velocidade da luz na fibra (px/s), tempo contornando um bloco e intervalo entre uma leva e outra (s). */
const SPEED = 430;
const AROUND = 0.55;
const EVERY = 2.7;
const TAIL = 130;
const GLOW = 26;
/** Folga das telas em volta do mapa, para o brilho não ser cortado na beirada (igual ao inset em map.css). */
const MARGIN = 32;
const COMET_STEPS = 12;
const NODE_STEPS = 8;
const WIRE_LUT_N = 64;
const NODE_LUT_N = 128;

type Point = [number, number];
type Node = {
  id: NodeId;
  el: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
  start: number;
  from: number;
  lap: number;
  lut: Float32Array;
};
type Wire = { a: Node; b: Node; points: Point[]; lut: Float32Array; length: number; lit: boolean };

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
  const out: Point[] = new Array(41);
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const u = 1 - t;
    const u2 = u * u;
    const t2 = t * t;
    out[i] = [
      u2 * u * p0[0] + 3 * u2 * t * c0[0] + 3 * u * t2 * c1[0] + t2 * t * p1[0],
      u2 * u * p0[1] + 3 * u2 * t * c0[1] + 3 * u * t2 * c1[1] + t2 * t * p1[1],
    ];
  }
  return out;
}

/** Reamostra uma curva em pontos igualmente espaçados por comprimento de arco: consulta em O(1). */
function buildWireLut(pts: Point[], n = WIRE_LUT_N): { lut: Float32Array; length: number } {
  const cum = new Float32Array(pts.length);
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    cum[i] = total;
  }
  const lut = new Float32Array((n + 1) * 2);
  if (total === 0) {
    for (let i = 0; i <= n; i++) {
      lut[i * 2] = pts[0][0];
      lut[i * 2 + 1] = pts[0][1];
    }
    return { lut, length: 0 };
  }
  let seg = 1;
  for (let i = 0; i <= n; i++) {
    const target = (i / n) * total;
    while (seg < pts.length - 1 && cum[seg] < target) seg++;
    const segLen = cum[seg] - cum[seg - 1] || 1;
    const f = (target - cum[seg - 1]) / segLen;
    lut[i * 2] = pts[seg - 1][0] + (pts[seg][0] - pts[seg - 1][0]) * f;
    lut[i * 2 + 1] = pts[seg - 1][1] + (pts[seg][1] - pts[seg - 1][1]) * f;
  }
  return { lut, length: total };
}

/**
 * Fibras e luz do mapa. A tela de baixo guarda os tubos e só é refeita quando a rota, o tamanho ou o tema mudam;
 * a de cima desenha a luz no relógio compartilhado de 30 fps, usando tabelas pré-calculadas e Path2D em cache.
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
  let litNodes: Node[] = [];
  let wires: Wire[] = [];
  let litWires: Wire[] = [];
  let clipPath: Path2D | null = null;
  let size: Point = [0, 0];
  let radius = 12;
  let wireStrokes: string[] = [];
  let nodeColors: string[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let end: Node | null = null;
  let t0 = 0;
  let seen = false;
  let beat = -1;
  let unsubTick: (() => void) | null = null;

  const perimeter = (n: Node) => 2 * (n.w + n.h) - 8 * radius + 2 * Math.PI * radius;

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

  const build = () => {
    size = [box.clientWidth, box.clientHeight];
    if (!size[0]) return;
    const firstNode = box.querySelector<HTMLElement>(".map__node");
    radius = (firstNode && parseFloat(getComputedStyle(firstNode).borderTopLeftRadius)) || 12;
    nodes = new Map();
    box.querySelectorAll<HTMLElement>(".map__node").forEach((el) => {
      if (!el.offsetWidth) return;
      const id = el.dataset.id as NodeId;
      nodes.set(id, { id, el, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, start: 0, from: 0, lap: 0, lut: new Float32Array(0) });
    });

    wires = EDGES.flatMap(([a, b]) => {
      const [na, nb] = [nodes.get(a), nodes.get(b)];
      if (!na || !nb) return [];
      const points = curve(na, nb);
      const { lut, length } = buildWireLut(points, WIRE_LUT_N);
      return [{ a: na, b: nb, points, lut, length, lit: path.has(a) && path.has(b) }];
    });
    litWires = wires.filter((w) => w.lit);

    // Na origem a luz nasce à esquerda e sai pela direita.
    nodes.forEach((n) => (n.from = edgeAt(n, [n.x, n.y + n.h / 2])));
    // Hora em que a luz chega a cada bloco. EDGES já vem da origem para o destino.
    end = null;
    for (const w of litWires) {
      const arrive = w.a.start + AROUND + w.length / SPEED;
      if (arrive > w.b.start) {
        w.b.start = arrive;
        w.b.from = edgeAt(w.b, w.points[w.points.length - 1]);
      }
      if (!end || w.b.start > end.start) end = w.b;
    }

    // Pré-calcula tabela de borda apenas para os nós ativos (que recebem contorno animado).
    litNodes = [];
    nodes.forEach((n) => {
      if (!path.has(n.id) || n === end) return;
      const r = Math.min(radius, n.w / 2, n.h / 2);
      const built = buildEdgeLut(n.w, n.h, r, 0, NODE_LUT_N);
      // Soma deslocamento do bloco direto na tabela.
      for (let i = 0; i < built.lut.length; i += 2) {
        built.lut[i] += n.x;
        built.lut[i + 1] += n.y;
      }
      n.lut = built.lut;
      n.lap = built.lap;
      litNodes.push(n);
    });

    // Pré-constrói Path2D de recorte ao redor dos blocos (uma vez por build, não a cada quadro).
    const cp = new Path2D();
    cp.rect(-40, -40, size[0] + 80, size[1] + 80);
    nodes.forEach((n) => cp.roundRect(n.x, n.y, n.w, n.h, radius));
    clipPath = cp;

    const style = getComputedStyle(box);
    const read = (v: string) => style.getPropertyValue(v).trim();
    const tones: Rgb[] = ["--f2", "--f3", "--f4"].map((v) => rgb(read(v)));
    const colors = ramp(tones, COMET_STEPS);
    wireStrokes = colors.map((c, i) => css(c, (i + 1) / COMET_STEPS));
    nodeColors = ramp(tones, NODE_STEPS).map((c) => css(c));
    sprites = colors.filter((_, i) => i % 2 === 0).map((c) => sprite(c, GLOW));

    const dpr = Math.min(devicePixelRatio, 1.5);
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
      const pts = w.points;
      back.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) back.lineTo(pts[i][0], pts[i][1]);
      back.stroke();
    };
    back.save();
    back.clip(cp, "evenodd");
    const sombra = read("--sombra");
    const tubo = read("--tubo");
    const tuboAceso = read("--tubo-aceso");
    const fio = read("--fio");
    for (const w of [...wires].sort((a, b) => Number(a.lit) - Number(b.lit))) {
      line(w, w.lit ? 11 : 7, `rgb(${sombra} / ${w.lit ? 0.16 : 0.09})`);
      line(w, w.lit ? 9 : 5.5, w.lit ? tuboAceso : tubo);
      line(w, w.lit ? 2.5 : 1, w.lit ? heat : fio);
    }
    back.restore();
  };

  /** Desenha um cometa percorrendo uma fibra (O(1) por ponto via LUT). */
  const drawWireComet = (w: Wire, head: number) => {
    const { lut, length } = w;
    if (length <= 0) return;
    const invLen = WIRE_LUT_N / length;
    let prevValid = false;
    let prevX = 0;
    let prevY = 0;
    const startD = head - TAIL;
    if (startD >= 0 && startD <= length) {
      const f = startD * invLen;
      const idx = (f | 0) << 1;
      const frac = f - (f | 0);
      prevX = lut[idx] + (lut[idx + 2] - lut[idx]) * frac;
      prevY = lut[idx + 1] + (lut[idx + 3] - lut[idx + 1]) * frac;
      prevValid = true;
    }

    for (let i = 1; i <= COMET_STEPS; i++) {
      const d = head - TAIL * (1 - i / COMET_STEPS);
      if (d < 0 || d > length) {
        prevValid = false;
        continue;
      }
      const f = d * invLen;
      const idx = (f | 0) << 1;
      const frac = f - (f | 0);
      const px = lut[idx] + (lut[idx + 2] - lut[idx]) * frac;
      const py = lut[idx + 1] + (lut[idx + 3] - lut[idx + 1]) * frac;
      const k = i / COMET_STEPS;
      if (prevValid) {
        if (i % 3 === 0) {
          const a = 0.2 * k * k;
          ctx.globalAlpha = 1 - Math.pow(1 - a, 5.5);
          ctx.drawImage(sprites[(i - 1) >> 1], px - GLOW, py - GLOW, GLOW * 2, GLOW * 2);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = wireStrokes[i - 1];
        ctx.lineWidth = 5 * (0.45 + 0.55 * k);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      prevX = px;
      prevY = py;
      prevValid = true;
    }
  };

  /** Desenha um cometa contornando um nó (O(1) por ponto via LUT do nó). */
  const drawNodeComet = (n: Node, runHalf: number, tail: number, way: number, fade: number) => {
    const { lut, lap, from } = n;
    if (lap <= 0) return;
    const invLap = 1 / lap;
    let prevValid = false;
    let prevX = 0;
    let prevY = 0;
    const s0 = runHalf - tail;
    if (s0 >= 0) {
      const u = (from + way * s0) * invLap;
      const f = (((u % 1) + 1) % 1) * NODE_LUT_N;
      const idx = (f | 0) << 1;
      const frac = f - (f | 0);
      prevX = lut[idx] + (lut[idx + 2] - lut[idx]) * frac;
      prevY = lut[idx + 1] + (lut[idx + 3] - lut[idx + 1]) * frac;
      prevValid = true;
    }

    for (let i = 1; i <= NODE_STEPS; i++) {
      const s = runHalf - tail * (1 - i / NODE_STEPS);
      if (s < 0) {
        prevValid = false;
        continue;
      }
      const u = (from + way * s) * invLap;
      const f = (((u % 1) + 1) % 1) * NODE_LUT_N;
      const idx = (f | 0) << 1;
      const frac = f - (f | 0);
      const px = lut[idx] + (lut[idx + 2] - lut[idx]) * frac;
      const py = lut[idx + 1] + (lut[idx + 3] - lut[idx + 1]) * frac;
      const k = i / NODE_STEPS;
      if (prevValid) {
        if (i >= 3 && (i & 1) === 1) {
          const a = 0.13 * k * k * fade;
          ctx.globalAlpha = 1 - Math.pow(1 - a, 5.5);
          ctx.drawImage(sprites[Math.min(sprites.length - 1, Math.floor((k * (COMET_STEPS - 1)) / 2))], px - GLOW, py - GLOW, GLOW * 2, GLOW * 2);
        }
        ctx.globalAlpha = k * fade;
        ctx.strokeStyle = nodeColors[i - 1];
        ctx.lineWidth = 2.5 * (0.45 + 0.55 * k);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      prevX = px;
      prevY = py;
      prevValid = true;
    }
  };

  const draw = (now: number) => {
    ctx.clearRect(-MARGIN, -MARGIN, size[0] + 2 * MARGIN, size[1] + 2 * MARGIN);
    if (!end || !clipPath) return;
    const t = (now - t0) / 1000;
    const whole = end.start + AROUND + 1.6;
    const firstWave = Math.max(0, Math.ceil((t - whole) / EVERY));
    const lastWave = Math.floor(t / EVERY);
    if (firstWave > lastWave) return;

    // Aplica o recorte uma única vez para todas as ondas nas fibras.
    ctx.save();
    ctx.clip(clipPath, "evenodd");
    for (let wave = firstWave; wave <= lastWave; wave++) {
      const u = t - wave * EVERY;
      for (let i = 0; i < litWires.length; i++) {
        const w = litWires[i];
        const head = (u - w.a.start - AROUND) * SPEED;
        if (head < 0 || head > w.length + TAIL) continue;
        drawWireComet(w, head);
      }
    }
    ctx.restore();

    // Contorno ao redor dos blocos ativos e pulso do destino.
    for (let wave = firstWave; wave <= lastWave; wave++) {
      const u = t - wave * EVERY;
      for (let i = 0; i < litNodes.length; i++) {
        const n = litNodes[i];
        const since = u - n.start;
        if (since < 0) continue;
        const fade = Math.exp(-Math.max(0, since - AROUND) * 3.2);
        if (fade < 0.03) continue;
        const half = n.lap * 0.5;
        const runHalf = Math.min(1, since / AROUND) * half;
        drawNodeComet(n, runHalf, half, 1, fade);
        drawNodeComet(n, runHalf, half, -1, fade);
      }
      if (u >= end.start && wave > beat) {
        beat = wave;
        end.el.animate({ scale: [1, 1.045, 1], filter: ["brightness(1)", "brightness(1.14)", "brightness(1)"] }, { duration: 620, easing: "ease-out" });
      }
    }
    ctx.globalAlpha = 1;
  };

  const restart = () => {
    t0 = performance.now();
    beat = -1;
  };
  const play = () => {
    if (seen && !still) {
      if (!unsubTick) unsubTick = subscribeTick(draw);
    } else if (unsubTick) {
      unsubTick();
      unsubTick = null;
    }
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
      unsubTick?.();
      [resized, visible, theme].forEach((o) => o.disconnect());
      tubes.remove();
      light.remove();
    },
  };
}
