/**
 * Ilustrações em traço de desenho. Cada uma é descrita uma vez e sai de dois jeitos: como SVG
 * (na página) e desenhada no canvas (na imagem salva), para as duas ficarem iguais.
 */
import { mulberry32 } from "./random";

export const INK = "#1B1712";
export const PINE = "#1F5C45";
const DOODLE = "#2D6F56";

/* ---------- pisca-pisca ---------- */

const BULB_COLORS = ["#FF5A5F", "#FFC94A", "#5BC0FF", "#FF8AD8", "#FFF1C9"];
const SOCKET = "M-4.6 1.6Q-4.6 0-3 0H3Q4.6 0 4.6 1.6V8.4H-4.6Z";
const BULB = "M0 7.4C5.6 8.2 8.2 13 7.2 18C6.4 22 3.4 26 0 27.8C-3.4 26-6.4 22-7.2 18C-8.2 13-5.6 8.2 0 7.4Z";
const SHINE = "M-3.7 12.6Q-4.4 16-2.7 19.2";

interface Bulb {
  x: number;
  y: number;
  rot: number;
  color: string;
}

export interface LightsModel {
  width: number;
  height: number;
  cord: string;
  bulbs: Bulb[];
}

export function lightsModel(width: number, height = 86): LightsModel {
  const swags = Math.max(2, Math.round(width / 150));
  const span = width / swags;
  const top = 4;
  const sag = 24;
  let cord = `M${-4} ${top}`;
  const bulbs: Bulb[] = [];
  let colorIndex = 0;
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    const x1 = x0 + span;
    const cx = (x0 + x1) / 2;
    const cy = top + sag * 2;
    cord += ` L${x0.toFixed(1)} ${top} Q${cx.toFixed(1)} ${cy} ${x1.toFixed(1)} ${top}`;
    for (const t of [0.2, 0.5, 0.8]) {
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
      const y = (1 - t) ** 2 * top + 2 * (1 - t) * t * cy + t ** 2 * top;
      const tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
      const ty = 2 * (1 - t) * (cy - top) + 2 * t * (top - cy);
      bulbs.push({ x, y, rot: (Math.atan2(ty, tx) * 180) / Math.PI * 0.75, color: BULB_COLORS[colorIndex++ % BULB_COLORS.length] });
    }
  }
  cord += ` L${width + 4} ${top}`;
  return { width, height, cord, bulbs };
}

export function lightsSvg(m: LightsModel): string {
  const glows = BULB_COLORS.map(
    (c, i) => `<radialGradient id="as-glow-${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`,
  ).join("");
  const bulbs = m.bulbs
    .map((b, i) => {
      const gi = BULB_COLORS.indexOf(b.color);
      return (
        `<g class="as-bulb" style="--i:${i % 2}" transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.rot.toFixed(1)}) scale(1.12)">` +
        `<circle class="as-bulb__glow" cx="0" cy="18" r="19" fill="url(#as-glow-${gi})"/>` +
        `<path d="${SOCKET}" fill="#2E4A3F" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="${BULB}" fill="${b.color}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
        `<path class="as-bulb__off" d="${BULB}" fill="${INK}" opacity="0"/>` +
        `<path d="${SHINE}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>` +
        `</g>`
      );
    })
    .join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}" viewBox="0 0 ${m.width} ${m.height}">` +
    `<defs>${glows}</defs>` +
    `<path d="${m.cord}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    bulbs +
    `</svg>`
  );
}

export function drawLights(ctx: CanvasRenderingContext2D, m: LightsModel, scale: number) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke(new Path2D(m.cord));
  const socket = new Path2D(SOCKET);
  const bulb = new Path2D(BULB);
  const shine = new Path2D(SHINE);
  for (const b of m.bulbs) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate((b.rot * Math.PI) / 180);
    ctx.scale(1.12, 1.12);
    const glow = ctx.createRadialGradient(0, 18, 0, 0, 18, 19);
    glow.addColorStop(0, hexA(b.color, 0.75));
    glow.addColorStop(1, hexA(b.color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 18, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2E4A3F";
    ctx.lineWidth = 1.6;
    ctx.fill(socket);
    ctx.stroke(socket);
    ctx.fillStyle = b.color;
    ctx.lineWidth = 1.8;
    ctx.fill(bulb);
    ctx.stroke(bulb);
    ctx.strokeStyle = "rgba(255,255,255,.75)";
    ctx.stroke(shine);
    ctx.strokeStyle = INK;
    ctx.restore();
  }
  ctx.restore();
}

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/* ---------- estampa do fundo: rabiscos natalinos, bem apagados ---------- */

export const TILE = 260;

function starPath(r: number, points = 5, inner = 0.45, cx = 0, cy = 0) {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * inner : r;
    d += `${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`;
  }
  return d + "Z";
}

function flakePath(r: number) {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const ex = Math.cos(a) * r;
    const ey = Math.sin(a) * r;
    d += `M0 0L${ex.toFixed(2)} ${ey.toFixed(2)}`;
    const bx = Math.cos(a) * r * 0.58;
    const by = Math.sin(a) * r * 0.58;
    for (const side of [-1, 1]) {
      const b = a + side * 0.75;
      d += `M${bx.toFixed(2)} ${by.toFixed(2)}L${(bx + Math.cos(b) * r * 0.34).toFixed(2)} ${(by + Math.sin(b) * r * 0.34).toFixed(2)}`;
    }
  }
  return d;
}

const SPARKLE = "M0 -8Q1 -1 8 0Q1 1 0 8Q-1 1 -8 0Q-1 -1 0 -8Z";
const HOLLY_LEAF = "M0 0C3 -5 8 -7 12 -5C14 -9 18 -9 20 -6C22 -2 19 2 16 3C18 6 15 9 11 8C7 9 3 5 0 0Z";
const HOLLY_VEIN = "M1 0Q9 -1 17 -4";
const CANE = "M0 20V2C0 -5 10 -5 10 2";
const CANE_STRIPES = "M-1.6 16L1.6 12M-1.6 10L1.6 6M-1.4 4L1.4 1";
const BELL = "M-7 6C-7 -2 -5 -8 0 -8C5 -8 7 -2 7 6L9 8H-9Z";
const BELL_DOT = "M-1.6 10.6a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0";

interface Doodle {
  d: string;
  x: number;
  y: number;
  rot: number;
  s: number;
  fill?: boolean;
}

const DOODLES: Doodle[] = [
  { d: starPath(11), x: 42, y: 44, rot: 12, s: 1 },
  { d: flakePath(11), x: 176, y: 34, rot: 8, s: 1 },
  { d: HOLLY_LEAF, x: 108, y: 128, rot: -18, s: 1 },
  { d: HOLLY_LEAF, x: 112, y: 128, rot: 200, s: 0.92 },
  { d: "M0 0a3 3 0 1 0 0.01 0M6 3a2.6 2.6 0 1 0 0.01 0M2 7a2.6 2.6 0 1 0 0.01 0", x: 106, y: 124, rot: 0, s: 1, fill: true },
  { d: HOLLY_VEIN, x: 108, y: 128, rot: -18, s: 1 },
  { d: CANE, x: 214, y: 112, rot: 16, s: 1 },
  { d: CANE_STRIPES, x: 214, y: 112, rot: 16, s: 1 },
  { d: SPARKLE, x: 64, y: 168, rot: 0, s: 0.9 },
  { d: starPath(7), x: 214, y: 214, rot: -14, s: 1 },
  { d: flakePath(8), x: 30, y: 226, rot: 20, s: 1 },
  { d: BELL, x: 150, y: 212, rot: -12, s: 1.05 },
  { d: BELL_DOT, x: 150, y: 212, rot: -12, s: 1.05, fill: true },
  { d: SPARKLE, x: 236, y: 52, rot: 0, s: 0.6 },
  { d: "M0 0a2 2 0 1 0 0.01 0", x: 140, y: 64, rot: 0, s: 1, fill: true },
  { d: "M0 0a1.6 1.6 0 1 0 0.01 0", x: 22, y: 120, rot: 0, s: 1, fill: true },
  { d: "M0 0a1.6 1.6 0 1 0 0.01 0", x: 190, y: 160, rot: 0, s: 1, fill: true },
];

export function patternSvg(): string {
  const body = DOODLES.map((g) => {
    const paint = g.fill
      ? `fill="${DOODLE}" stroke="none"`
      : `fill="none" stroke="${DOODLE}" stroke-width="${(2.3 / g.s).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"`;
    return `<path d="${g.d}" ${paint} transform="translate(${g.x} ${g.y}) rotate(${g.rot}) scale(${g.s})"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}">${body}</svg>`;
}

export function patternTile(scale: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(TILE * scale);
  canvas.height = Math.round(TILE * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width / TILE, canvas.height / TILE);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const g of DOODLES) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate((g.rot * Math.PI) / 180);
    ctx.scale(g.s, g.s);
    const path = new Path2D(g.d);
    if (g.fill) {
      ctx.fillStyle = DOODLE;
      ctx.fill(path);
    } else {
      ctx.strokeStyle = DOODLE;
      ctx.lineWidth = 2.3 / g.s;
      ctx.stroke(path);
    }
    ctx.restore();
  }
  return canvas;
}

/* ---------- etiqueta do presente: ícones e barbante ---------- */

const TAG_RED = "#E5383B";
const TAG_GOLD = "#FFC94A";

export type IconName = "presente" | "calendario";

/** Partes de cada ícone numa caixa de 32 × 32, de trás para a frente; sem `fill`, é só traço. */
export const ICONS: Record<IconName, Array<{ d: string; fill?: string }>> = {
  presente: [
    { d: "M5.5 14.5H26.5V28H5.5Z", fill: TAG_RED },
    { d: "M3.5 9.5H28.5V14.5H3.5Z", fill: TAG_RED },
    { d: "M13.7 9.5H18.3V28H13.7Z", fill: TAG_GOLD },
    { d: "M16 9.5C13.6 4.2 8.2 3.4 8.6 6.9C8.9 9.2 12.4 9.5 16 9.5Z", fill: TAG_GOLD },
    { d: "M16 9.5C18.4 4.2 23.8 3.4 23.4 6.9C23.1 9.2 19.6 9.5 16 9.5Z", fill: TAG_GOLD },
  ],
  calendario: [
    { d: "M4.5 9Q4.5 7 6.5 7H25.5Q27.5 7 27.5 9V26.5Q27.5 28.5 25.5 28.5H6.5Q4.5 28.5 4.5 26.5Z", fill: "#FFFDF5" },
    { d: "M4.5 9Q4.5 7 6.5 7H25.5Q27.5 7 27.5 9V13H4.5Z", fill: TAG_RED },
    { d: "M10.5 4.2V9.6M21.5 4.2V9.6" },
    { d: starPath(5.8, 5, 0.47, 16, 21), fill: TAG_GOLD },
  ],
};
export const ICON_STROKE = 1.9;

/** Barbante amarrado no furo da etiqueta: sai do furo (0, 0) e as pontas caem para a esquerda. */
export const TWINE = ["M0 0C-6 -3 -10 -9 -17 -10S-28 -12 -34 -19", "M0 0C-6 4 -9 11 -16 13S-25 16 -29 23"];
/** Contorno de nanquim e, por cima, o cordão vermelho. */
export const TWINE_LAYERS = [
  { color: INK, width: 5.4 },
  { color: TAG_RED, width: 3 },
];

export function drawIcon(ctx: CanvasRenderingContext2D, name: IconName, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 32, size / 32);
  ctx.strokeStyle = INK;
  ctx.lineWidth = ICON_STROKE;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const part of ICONS[name]) {
    const path = new Path2D(part.d);
    if (part.fill) {
      ctx.fillStyle = part.fill;
      ctx.fill(path);
    }
    ctx.stroke(path);
  }
  ctx.restore();
}

export function drawTwine(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  for (const layer of TWINE_LAYERS) {
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = layer.width;
    for (const d of TWINE) ctx.stroke(new Path2D(d));
  }
  ctx.restore();
}

/* ---------- letreiro: letras pulando, como escritas à mão ---------- */

export interface Letter {
  ch: string;
  rot: number;
  dy: number;
}

/** `null` marca espaço. A mesma semente dá o mesmo pulo na página e na imagem. */
export function letterJitter(text: string, seed: number): Array<Letter | null> {
  const rng = mulberry32(seed);
  return Array.from(text).map((ch) => (ch === " " ? null : { ch, rot: (rng() - 0.5) * 10, dy: (rng() - 0.5) * 0.1 }));
}

/** Letreiro no canvas, centrado em `x`: sombra, contorno e miolo, como no CSS da página. */
export function drawLettering(ctx: CanvasRenderingContext2D, text: string, seed: number, x: number, baseline: number, size: number, fill: string) {
  const letters = letterJitter(text, seed);
  ctx.save();
  ctx.font = `${size}px Chewy, "Comic Sans MS", sans-serif`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  const space = ctx.measureText(" ").width;
  const widths = letters.map((l) => (l ? ctx.measureText(l.ch).width : space));
  const total = widths.reduce((a, b) => a + b, 0);
  // gira em volta do meio da letra, como o `rotate` do CSS faz
  const mid = size * 0.34;
  const layers: Array<(l: Letter) => void> = [
    (l) => {
      ctx.fillStyle = INK;
      ctx.strokeStyle = INK;
      ctx.lineWidth = size * 0.14;
      ctx.strokeText(l.ch, 0, mid + size * 0.085);
      ctx.fillText(l.ch, 0, mid + size * 0.085);
    },
    (l) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = size * 0.14;
      ctx.strokeText(l.ch, 0, mid);
    },
    (l) => {
      ctx.fillStyle = fill;
      ctx.fillText(l.ch, 0, mid);
    },
  ];
  for (const paint of layers) {
    let cursor = x - total / 2;
    letters.forEach((l, i) => {
      const w = widths[i];
      if (l) {
        ctx.save();
        ctx.translate(cursor + w / 2, baseline + l.dy * size - mid);
        ctx.rotate((l.rot * Math.PI) / 180);
        paint(l);
        ctx.restore();
      }
      cursor += w;
    });
  }
  ctx.restore();
}
