const CARDS = ".map, .tools__grid li, .pan__track li, .card, .services, .viewer__box, .facts, .rules li, .contact__row li a";
/** Pontos por cometa, da cauda à cabeça. */
const STEPS = 34;

type Beam = { card: HTMLElement; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; w: number; h: number; r: number; live: boolean; lap: number; heads: number; glow: number; offset: number; colors: string[]; sprites: HTMLCanvasElement[] };

/** Ponto a uma distância `s` do início, andando pela borda arredondada no sentido horário. */
export function onEdge(s: number, w: number, h: number, r: number): [number, number] {
  const arc = (Math.PI / 2) * r;
  const sides = [w - 2 * r, arc, h - 2 * r, arc, w - 2 * r, arc, h - 2 * r, arc];
  const total = sides.reduce((a, b) => a + b);
  let d = ((s % total) + total) % total;
  let i = 0;
  while (d > sides[i] && i < 7) d -= sides[i++];
  const turn = (cx: number, cy: number, from: number): [number, number] => [cx + r * Math.cos(from + d / r), cy + r * Math.sin(from + d / r)];
  switch (i) {
    case 0: return [r + d, 0];
    case 1: return turn(w - r, r, -Math.PI / 2);
    case 2: return [w, r + d];
    case 3: return turn(w - r, h - r, 0);
    case 4: return [w - r - d, h];
    case 5: return turn(r, h - r, Math.PI / 2);
    case 6: return [0, h - r - d];
    default: return turn(r, r, Math.PI);
  }
}

export type Rgb = [number, number, number];
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const css = (c: Rgb, a = 1) => `rgb(${c.map(Math.round).join(" ")} / ${a})`;
/** Cor do cometa em cada ponto, sem degraus: da brasa na cauda à chama na cabeça. */
export function ramp(tones: Rgb[]): Rgb[] {
  return Array.from({ length: STEPS }, (_, i) => {
    const t = Math.min(0.999, Math.max(0, (i / (STEPS - 1) - 0.35) / 0.65)) * (tones.length - 1);
    const a = tones[Math.floor(t)];
    const b = tones[Math.floor(t) + 1];
    return a.map((v, j) => v + (b[j] - v) * (t % 1)) as Rgb;
  });
}

/** Mancha de luz pronta: carimbar é muito mais leve que desfocar a cada quadro. */
export function sprite(color: Rgb, radius: number) {
  const c = document.createElement("canvas");
  c.width = c.height = radius * 2;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(radius, radius, 0, radius, radius, radius);
  // A ponta é a própria cor com transparência zero: "transparent" é preto e deixaria o halo cinza.
  [1, 0.42, 0.12, 0].forEach((a, i) => g.addColorStop(i / 3, css(color, a)));
  x.fillStyle = g;
  x.fillRect(0, 0, radius * 2, radius * 2);
  return c;
}

/**
 * Feixe que percorre a borda dos cards. Só o trecho aceso é desenhado, 30 vezes por segundo, e só no que está na tela.
 * Um degradê cônico girando atrás de uma máscara dava desenho parecido, mas pedia à placa de vídeo um disco maior que o
 * card e travava a primeira rolagem.
 */
export function watchBeams() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const beams = new Map<Element, Beam>();
  let frame = 0;
  let last = 0;

  const dress = (b: Beam) => {
    const style = getComputedStyle(b.card);
    const steps = ramp(["--f2", "--f3", "--f4"].map((v) => rgb(style.getPropertyValue(v).trim())));
    b.colors = steps.map((c) => css(c));
    b.r = parseFloat(style.borderTopLeftRadius) || 0;
    b.sprites = b.glow ? steps.filter((_, i) => i % 4 === 0).map((c) => sprite(c, b.glow)) : [];
  };

  const draw = (b: Beam, now: number) => {
    const { ctx, w, h } = b;
    ctx.clearRect(0, 0, w, h);
    const inset = 0.9;
    const bw = w - 2 * inset;
    const bh = h - 2 * inset;
    const r = Math.min(b.r, bw / 2, bh / 2);
    const lap = 2 * (bw + bh) - 8 * r + 2 * Math.PI * r;
    const length = Math.min(lap * 0.34, 560);
    const at = (s: number) => onEdge(s, bw, bh, r);
    for (let n = 0; n < b.heads; n++) {
      const head = (now / 1000 / b.lap + b.offset + n / b.heads) * lap;
      for (let i = 0; i < STEPS; i++) {
        const k = (i + 1) / STEPS;
        const from = head - length * (1 - i / STEPS);
        const [x, y] = at(from + length / STEPS);
        if (b.glow) {
          ctx.globalAlpha = 0.15 * k * k;
          ctx.drawImage(b.sprites[i >> 2], x + inset - b.glow, y + inset - b.glow);
        }
        ctx.globalAlpha = Math.min(1, k * k * 1.15);
        ctx.strokeStyle = b.colors[i];
        ctx.beginPath();
        for (let j = 0; j <= 3; j++) {
          const [px, py] = at(from + ((length / STEPS) * j) / 3);
          ctx.lineTo(px + inset, py + inset);
        }
        ctx.stroke();
      }
    }
  };

  const loop = (now: number) => {
    frame = 0;
    let any = false;
    const due = now - last > 30;
    if (due) last = now;
    for (const b of beams.values()) {
      if (!b.live || !b.w) continue;
      any = true;
      if (due) draw(b, now);
    }
    if (any) frame = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(loop);
  };

  const size = new ResizeObserver((entries) => {
    for (const e of entries) {
      const b = beams.get(e.target);
      if (!b) continue;
      b.w = b.card.clientWidth;
      b.h = b.card.clientHeight;
      if (b.live) fit(b);
    }
  });
  /** A tela só ocupa memória enquanto o card está visível. */
  const fit = (b: Beam) => {
    const dpr = Math.min(devicePixelRatio, b.glow ? 2 : 1.5);
    b.canvas.width = Math.round(b.w * dpr);
    b.canvas.height = Math.round(b.h * dpr);
    b.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.ctx.lineWidth = b.glow ? 2 : 1.75;
  };
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const b = beams.get(e.target);
        if (!b) continue;
        // Card coberto por outro no baralho conta como fora da tela: sobra só a aba dele.
        const live = e.isIntersecting && e.intersectionRect.height > 70;
        if (live === b.live) continue;
        b.live = live;
        if (live) {
          dress(b);
          fit(b);
          wake();
        } else b.canvas.width = b.canvas.height = 0;
      }
    },
    { threshold: [0, 0.05, 0.1, 0.2, 0.4] },
  );

  document.querySelectorAll<HTMLElement>(CARDS).forEach((card, i) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.className = "feixe";
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = canvas.height = 0;
    card.append(canvas);
    const tool = card.matches(".tools__grid li");
    const big = tool && !card.previousElementSibling;
    beams.set(card, { card, canvas, ctx, w: 0, h: 0, r: 0, live: false, lap: big ? 9 : tool ? 6 : 11, heads: big ? 2 : 1, glow: tool ? 46 : 0, offset: (i * 0.37) % 1, colors: [], sprites: [] });
    size.observe(card);
    seen.observe(card);
  });
  const theme = new MutationObserver(() => beams.forEach((b) => b.live && dress(b)));
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  return () => {
    cancelAnimationFrame(frame);
    [size, seen, theme].forEach((o) => o.disconnect());
    beams.forEach((b) => b.canvas.remove());
  };
}
