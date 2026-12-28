import { subscribeTick } from "../lib/ticker";

const CARDS = ".map, .tools__grid li, .pan__track li, .card, .services, .viewer__box, .facts, .rules li, .contact__row li a";
/** Pontos por cometa, da cauda à cabeça (mesma fluidez suave do original). */
const STEPS = 34;

type Palette = { strokes: string[]; sprites: HTMLCanvasElement[] };
type Beam = {
  card: HTMLElement;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  w: number;
  h: number;
  r: number;
  bw: number;
  bh: number;
  cr: number;
  sw: number;
  sh: number;
  arc: number;
  lap: number;
  length: number;
  live: boolean;
  speed: number;
  heads: number;
  glow: number;
  offset: number;
  pal: Palette | null;
  dirty: Float32Array;
  dirtyCount: number;
  isBright: boolean;
  ruleIndex: number;
  deckIndex: number;
  topEnd: number;
};

/** Buffer reutilizado para evitar alocações de tupla [x, y] a cada vértice. */
export const pt = new Float64Array(2);

/**
 * Escreve em `out[0], out[1]` o ponto exato a uma distância `s` ao longo de uma borda arredondada
 * no sentido horário: arcos circulares exatos nas curvas, zero trigonometria nas retas e zero alocações.
 */
export function sampleEdge(
  s: number,
  w: number,
  h: number,
  r: number,
  sw: number,
  sh: number,
  arc: number,
  lap: number,
  ox: number,
  oy: number,
  out: Float64Array = pt,
): void {
  let d = ((s % lap) + lap) % lap;
  if (d <= sw) {
    out[0] = ox + r + d;
    out[1] = oy;
    return;
  }
  d -= sw;
  if (r > 0 && d <= arc) {
    const a = -Math.PI * 0.5 + d / r;
    out[0] = ox + w - r + r * Math.cos(a);
    out[1] = oy + r + r * Math.sin(a);
    return;
  }
  d -= arc;
  if (d <= sh) {
    out[0] = ox + w;
    out[1] = oy + r + d;
    return;
  }
  d -= sh;
  if (r > 0 && d <= arc) {
    const a = d / r;
    out[0] = ox + w - r + r * Math.cos(a);
    out[1] = oy + h - r + r * Math.sin(a);
    return;
  }
  d -= arc;
  if (d <= sw) {
    out[0] = ox + w - r - d;
    out[1] = oy + h;
    return;
  }
  d -= sw;
  if (r > 0 && d <= arc) {
    const a = Math.PI * 0.5 + d / r;
    out[0] = ox + r + r * Math.cos(a);
    out[1] = oy + h - r + r * Math.sin(a);
    return;
  }
  d -= arc;
  if (d <= sh) {
    out[0] = ox;
    out[1] = oy + h - r - d;
    return;
  }
  d -= sh;
  const a = Math.PI + (r > 0 ? d / r : 0);
  out[0] = ox + r + r * Math.cos(a);
  out[1] = oy + r + r * Math.sin(a);
}

/** Ponto a uma distância `s` do início, andando pela borda arredondada no sentido horário. */
export function onEdge(s: number, w: number, h: number, r: number): [number, number] {
  const cr = Math.min(r, w * 0.5, h * 0.5);
  const sw = Math.max(0, w - 2 * cr);
  const sh = Math.max(0, h - 2 * cr);
  const arc = Math.PI * 0.5 * cr;
  const lap = 2 * (sw + sh) + 4 * arc;
  sampleEdge(s, w, h, cr, sw, sh, arc, lap, 0, 0, pt);
  return [pt[0], pt[1]];
}

export type Rgb = [number, number, number];
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const css = (c: Rgb, a = 1) => (a >= 0.999 ? `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0})` : `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0} / ${a.toFixed(3)})`);

/** Cor do cometa em cada ponto, sem degraus: da brasa na cauda à chama na cabeça. */
export function ramp(tones: Rgb[], steps = STEPS): Rgb[] {
  return Array.from({ length: steps }, (_, i) => {
    const t = Math.min(0.999, Math.max(0, (i / (steps - 1) - 0.35) / 0.65)) * (tones.length - 1);
    const a = tones[Math.floor(t)];
    const b = tones[Math.floor(t) + 1];
    const f = t % 1;
    return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)];
  });
}

/** Mancha de luz pronta em meia resolução (gradiente radial suave escala 2x sem perda e lê 4x menos texels). */
export function sprite(color: Rgb, radius: number) {
  const half = Math.max(12, Math.round(radius * 0.5));
  const c = document.createElement("canvas");
  c.width = c.height = half * 2;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(half, half, 0, half, half, half);
  // A ponta é a própria cor com transparência zero: "transparent" é preto e deixaria o halo cinza.
  [1, 0.42, 0.12, 0].forEach((a, i) => g.addColorStop(i / 3, css(color, a)));
  x.fillStyle = g;
  x.fillRect(0, 0, half * 2, half * 2);
  return c;
}

/**
 * Feixe que percorre a borda dos cards. Só cria canvas no que chega à tela, usa geometria exata
 * sem alocações (curvas perfeitas nos cantos arredondados), limpa só a área suja e compartilha
 * o relógio de 30 fps com os demais efeitos.
 */
export function watchBeams() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const beams = new Map<Element, Beam>();
  const paletteCache = new Map<string, Palette>();
  let liveCount = 0;
  let unsubTick: (() => void) | null = null;
  let vh = window.innerHeight || 1;

  // Posições cacheadas uma única vez por zona (refeitas só em resize) para pular cards ocultos.
  const rulesEl = document.querySelector<HTMLElement>(".rules");
  let rulesMeasured = false;
  let rulesTop = 0;
  let rulesHeight = 0;
  const deckEl = document.querySelector<HTMLElement>(".deck__cards");
  let deckMeasured = false;
  let deckTop = 0;
  let deckStep = 0;
  let deckStick = 0;
  let deckStickyActive = false;

  const measureRules = () => {
    rulesMeasured = true;
    vh = window.innerHeight || 1;
    if (rulesEl && rulesEl.offsetHeight > vh * 2.5) {
      rulesTop = rulesEl.getBoundingClientRect().top + window.scrollY;
      rulesHeight = rulesEl.offsetHeight;
    } else {
      rulesHeight = 0;
    }
  };
  const measureDeck = () => {
    deckMeasured = true;
    vh = window.innerHeight || 1;
    if (!deckEl) return;
    const firstLi = deckEl.firstElementChild as HTMLElement | null;
    const secondLi = firstLi?.nextElementSibling as HTMLElement | null;
    if (firstLi && secondLi && getComputedStyle(firstLi).position === "sticky") {
      deckStickyActive = true;
      deckTop = deckEl.getBoundingClientRect().top + window.scrollY;
      deckStick = parseFloat(getComputedStyle(firstLi).top) || 88;
      deckStep = firstLi.offsetHeight + vh * 0.28;
    } else {
      deckStickyActive = false;
    }
  };

  const getPalette = (isBright: boolean, glow: number): Palette => {
    const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const key = `${theme}:${isBright ? 1 : 0}:${glow}`;
    const hit = paletteCache.get(key);
    if (hit) return hit;
    const hexes: [string, string, string] = isBright
      ? ["#ffe9b0", "#fff6d6", "#fffdf5"]
      : theme === "dark"
        ? ["#ff4024", "#ff8420", "#ffd257"]
        : ["#ffb52e", "#ff7a1f", "#ff3b1f"];
    const steps = ramp(hexes.map(rgb), STEPS);
    const strokes = steps.map((c, i) => {
      const k = (i + 1) / STEPS;
      return css(c, Math.min(1, k * k * 1.15));
    });
    const sprites = glow ? steps.filter((_, i) => i % 4 === 0).map((c) => sprite(c, glow)) : [];
    const pal: Palette = { strokes, sprites };
    paletteCache.set(key, pal);
    return pal;
  };

  const fit = (b: Beam) => {
    if (!b.canvas || !b.ctx || !b.w || !b.h) return;
    const dpr = Math.min(devicePixelRatio, b.glow ? 2 : 1.5);
    const cw = Math.round(b.w * dpr);
    const ch = Math.round(b.h * dpr);
    if (b.canvas.width !== cw || b.canvas.height !== ch) {
      b.canvas.width = cw;
      b.canvas.height = ch;
    }
    b.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.ctx.lineWidth = b.glow ? 2 : 1.75;
    b.ctx.lineCap = "butt";
    const inset = 0.9;
    b.bw = Math.max(4, b.w - 2 * inset);
    b.bh = Math.max(4, b.h - 2 * inset);
    b.cr = Math.min(b.r, b.bw * 0.5, b.bh * 0.5);
    b.sw = Math.max(0, b.bw - 2 * b.cr);
    b.sh = Math.max(0, b.bh - 2 * b.cr);
    b.arc = Math.PI * 0.5 * b.cr;
    b.lap = 2 * (b.sw + b.sh) + 4 * b.arc;
    b.length = Math.min(b.lap * 0.34, 560);
    b.topEnd = (b.bw + Math.PI * b.cr) / b.lap;
    b.dirtyCount = 0;
  };

  const ensureCanvas = (b: Beam) => {
    if (b.canvas) return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.className = "feixe";
    canvas.setAttribute("aria-hidden", "true");
    b.card.append(canvas);
    b.canvas = canvas;
    b.ctx = ctx;
    b.r = parseFloat(getComputedStyle(b.card).borderTopLeftRadius) || 20;
    b.w = b.card.clientWidth;
    b.h = b.card.clientHeight;
    b.pal = getPalette(b.isBright, b.glow);
    size.observe(b.card);
    fit(b);
  };

  const clearDirty = (b: Beam) => {
    const ctx = b.ctx;
    const n = b.dirtyCount;
    if (!ctx || !n) return;
    const d = b.dirty;
    for (let i = 0; i < n; i++) {
      const o = i << 2;
      ctx.clearRect(d[o], d[o + 1], d[o + 2] - d[o], d[o + 3] - d[o + 1]);
    }
    b.dirtyCount = 0;
  };

  const draw = (b: Beam, now: number, curY: number) => {
    const ctx = b.ctx;
    const pal = b.pal;
    if (!ctx || !pal || !b.lap) return;

    if (b.ruleIndex >= 0 && rulesHeight) {
      const passo = vh * 0.72;
      const pos = curY - rulesTop;
      const foco = passo * (b.ruleIndex + 1);
      if (pos < foco - passo * 2.18 || pos > foco + passo * 0.6) {
        clearDirty(b);
        return;
      }
    }

    const { bw, bh, cr, sw, sh, arc, lap, length, glow } = b;
    const inset = 0.9;
    const stepLen = length / STEPS;
    const pad = glow + 4;

    if (b.deckIndex >= 0 && deckStickyActive && deckStep && curY > deckTop + (b.deckIndex + 1) * deckStep - deckStick - 16) {
      const fracLen = length / lap;
      const h0 = ((now * 0.001) / b.speed + b.offset) % 1;
      const tail0 = h0 - fracLen;
      const onTop = h0 <= b.topEnd + 0.04 || (tail0 < 0 && 1 + tail0 <= b.topEnd + 0.04) || h0 >= 0.94;
      if (!onTop) {
        clearDirty(b);
        return;
      }
    }

    clearDirty(b);
    let dc = 0;

    for (let n = 0; n < b.heads; n++) {
      const head = (((now * 0.001) / b.speed + b.offset + n / b.heads) % 1) * lap;
      let minX = b.w;
      let minY = b.h;
      let maxX = 0;
      let maxY = 0;

      // Halo contínuo nas ferramentas (17 carimbos suaves de 92px em meia resolução).
      if (glow) {
        const dGlow = glow * 2;
        for (let i = 1; i < STEPS; i += 2) {
          const k = (i + 1) / STEPS;
          const s = head - length * (1 - k);
          sampleEdge(s, bw, bh, cr, sw, sh, arc, lap, inset, inset, pt);
          const x = pt[0];
          const y = pt[1];
          const a = 0.15 * k * k;
          ctx.globalAlpha = 1 - (1 - a) * (1 - a);
          ctx.drawImage(pal.sprites[i >> 2], x - glow, y - glow, dGlow, dGlow);
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
        ctx.globalAlpha = 1;
      }

      // 34 passos × 3 subsegmentos diretamente no arco exato: curvas perfeitas e degradê sem degraus.
      for (let i = 2; i < STEPS; i++) {
        const from = head - length * (1 - i / STEPS);
        ctx.strokeStyle = pal.strokes[i];
        ctx.beginPath();
        for (let j = 0; j <= 3; j++) {
          sampleEdge(from + (stepLen * j) / 3, bw, bh, cr, sw, sh, arc, lap, inset, inset, pt);
          const px = pt[0];
          const py = pt[1];
          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
          if (px < minX) minX = px;
          if (py < minY) minY = py;
          if (px > maxX) maxX = px;
          if (py > maxY) maxY = py;
        }
        ctx.stroke();
      }

      if (maxX >= minX) {
        const o = dc << 2;
        b.dirty[o] = Math.max(0, Math.floor(minX - pad));
        b.dirty[o + 1] = Math.max(0, Math.floor(minY - pad));
        b.dirty[o + 2] = Math.min(b.w, Math.ceil(maxX + pad));
        b.dirty[o + 3] = Math.min(b.h, Math.ceil(maxY + pad));
        dc++;
      }
    }
    b.dirtyCount = dc;
  };

  const tick = (now: number, curY: number) => {
    for (const b of beams.values()) {
      if (!b.live || !b.w) continue;
      draw(b, now, curY);
    }
  };

  const syncTicker = () => {
    if (liveCount > 0 && !unsubTick) unsubTick = subscribeTick(tick);
    else if (liveCount === 0 && unsubTick) {
      unsubTick();
      unsubTick = null;
    }
  };

  const size = new ResizeObserver((entries) => {
    for (const e of entries) {
      const b = beams.get(e.target);
      if (!b) continue;
      const nw = b.card.clientWidth;
      const nh = b.card.clientHeight;
      if (nw === b.w && nh === b.h) continue;
      b.w = nw;
      b.h = nh;
      if (b.live) fit(b);
    }
  });

  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const b = beams.get(e.target);
        if (!b) continue;
        const live = e.isIntersecting && e.intersectionRect.height > 70;
        if (live === b.live) continue;
        b.live = live;
        if (live) {
          liveCount++;
          ensureCanvas(b);
          if (b.ruleIndex >= 0 && !rulesMeasured) measureRules();
          if (b.deckIndex >= 0 && !deckMeasured) measureDeck();
          if (b.w) fit(b);
        } else {
          liveCount = Math.max(0, liveCount - 1);
          clearDirty(b);
        }
      }
      syncTicker();
    },
    { threshold: [0, 0.05, 0.1, 0.2, 0.4] },
  );

  const deckCards = deckEl ? [...deckEl.querySelectorAll<HTMLElement>(":scope > li > .card")] : [];
  const ruleItems = rulesEl ? [...rulesEl.querySelectorAll<HTMLElement>("li")] : [];

  document.querySelectorAll<HTMLElement>(CARDS).forEach((card, i) => {
    const tool = card.matches(".tools__grid li");
    const big = tool && !card.previousElementSibling;
    const ruleIndex = ruleItems.indexOf(card);
    const deckIndex = deckCards.indexOf(card);
    const isBright = card.matches(".facts") || (ruleIndex >= 0 && ruleIndex === ruleItems.length - 1);
    beams.set(card, {
      card,
      canvas: null,
      ctx: null,
      w: 0,
      h: 0,
      r: 0,
      bw: 0,
      bh: 0,
      cr: 0,
      sw: 0,
      sh: 0,
      arc: 0,
      lap: 0,
      length: 0,
      live: false,
      speed: big ? 9 : tool ? 6 : 11,
      heads: big ? 2 : 1,
      glow: tool ? 46 : 0,
      offset: (i * 0.37) % 1,
      pal: null,
      dirty: new Float32Array(8),
      dirtyCount: 0,
      isBright,
      ruleIndex,
      deckIndex: deckIndex >= 0 && deckIndex < deckCards.length - 1 ? deckIndex : -1,
      topEnd: 0.35,
    });
    seen.observe(card);
  });

  const onResize = () => {
    rulesMeasured = false;
    deckMeasured = false;
    vh = window.innerHeight || 1;
  };
  window.addEventListener("resize", onResize);

  const theme = new MutationObserver(() => {
    beams.forEach((b) => {
      if (b.canvas) b.pal = getPalette(b.isBright, b.glow);
    });
  });
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  return () => {
    unsubTick?.();
    [size, seen, theme].forEach((o) => o.disconnect());
    window.removeEventListener("resize", onResize);
    beams.forEach((b) => b.canvas?.remove());
  };
}
