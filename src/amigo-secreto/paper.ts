/**
 * O papelzinho: uma folha de caderno feita de triângulos, com o nome escrito numa textura.
 *
 * Para amassar, a folha é dobrada três vezes sobre si mesma (cada dobra gira uma parte dela em
 * 180° em volta de uma linha), ganha um ruído de amassado e é puxada para virar uma bolinha.
 * Desamassar é o caminho de volta: cada toque desfaz uma dobra (da última para a primeira) e
 * diminui o amassado. Cada triângulo recebe a textura por uma transformação afim, uma sombra
 * conforme a inclinação e traço de nanquim nas dobras, no estilo de desenho.
 */
import { mulberry32 } from "./random";

export const PAPER_W = 1.5;
export const PAPER_H = 1;
/** Toques até o papel ficar liso. */
export const TAPS = 5;

const COLS = 11;
const ROWS = 8;
const FOLDS = 3;

const INK = "#1B1712";
const PAPER = "#FFFDF5";
const RULE = "#A9C8EC";
const MARGIN = "#EE8E8E";
const PEN = "#2341A8";
const SHADE_RGB = "62, 80, 128";

/* Cada coluna é um estado de repouso, do papel amassado (0) ao liso (TAPS). */
const NOISE = [1, 0.74, 0.52, 0.34, 0.17, 0];
const ROUND = [1, 0.55, 0.2, 0, 0, 0];
const ROT = [14, -9, 6, -4, 2.5, -2];
/** Dobra que se abre na passagem k → k+1 (-1: nenhuma; nessas o papel só afrouxa ou alisa). */
const OPENS = [-1, 2, 1, 0, -1];

const NOISE_XY = 0.085;
const NOISE_Z = 0.2;
/** Um resto de relevo que fica no papel liso, para ele parecer desamassado e não novo. */
const NOISE_Z_REST = 0.03;

const LIGHT = (() => {
  const v = [-0.5, -0.62, 0.6];
  const len = Math.hypot(v[0], v[1], v[2]);
  return v.map((c) => c / len) as [number, number, number];
})();

interface Fold {
  ax: number;
  ay: number;
  nx: number;
  ny: number;
  moving: Uint8Array;
  lift: number;
}

export interface PaperMesh {
  count: number;
  flat: Float32Array;
  noise: Float32Array;
  tris: Uint16Array;
  triEdges: Uint16Array;
  edgeTris: Int16Array;
  edgeVerts: Uint16Array;
  folds: Fold[];
  /** Marca de dobra que sobra no papel liso, por aresta (0 a 1). */
  residual: Float32Array;
  centers: Float32Array;
  zooms: Float32Array;
}

interface Frame {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  layer: Float32Array;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number) => {
  const s = 1.5;
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
};

function newFrame(n: number): Frame {
  return { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), layer: new Float32Array(n) };
}

function stageAt(p: number) {
  const k = Math.min(Math.max(Math.floor(p), 0), TAPS - 1);
  return { k, t: clamp01(p - k) };
}

function foldAngle(j: number, p: number): number {
  const k = OPENS.indexOf(j);
  if (p <= k) return Math.PI;
  if (p >= k + 1) return 0;
  return Math.PI * (1 - easeInOut(p - k));
}

export function buildMesh(seed: number): PaperMesh {
  const rng = mulberry32(seed);
  const count = COLS * ROWS;
  const cw = PAPER_W / (COLS - 1);
  const ch = PAPER_H / (ROWS - 1);

  const flat = new Float32Array(count * 2);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const onX = c === 0 || c === COLS - 1;
      const onY = r === 0 || r === ROWS - 1;
      let x = -PAPER_W / 2 + c * cw;
      let y = -PAPER_H / 2 + r * ch;
      if (!onX) x += (rng() - 0.5) * cw * 0.55;
      if (!onY) y += (rng() - 0.5) * ch * 0.55;
      // borda cortada à mão: um tremidinho para fora e para dentro
      if (onX) x += (rng() - 0.5) * 0.014;
      if (onY) y += (rng() - 0.5) * 0.014;
      flat[i * 2] = x;
      flat[i * 2 + 1] = y;
    }
  }

  const triList: number[] = [];
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = r * COLS + c;
      const b = a + 1;
      const d = a + COLS;
      const e = d + 1;
      if (rng() < 0.5) triList.push(a, b, e, a, e, d);
      else triList.push(a, b, d, b, e, d);
    }
  }
  const tris = Uint16Array.from(triList);
  const triCount = tris.length / 3;

  const edgeIndex = new Map<number, number>();
  const edgeVertsList: number[] = [];
  const edgeTrisList: number[] = [];
  const triEdges = new Uint16Array(triCount * 3);
  for (let t = 0; t < triCount; t++) {
    for (let s = 0; s < 3; s++) {
      const v0 = tris[t * 3 + s];
      const v1 = tris[t * 3 + ((s + 1) % 3)];
      const key = Math.min(v0, v1) * count + Math.max(v0, v1);
      let e = edgeIndex.get(key);
      if (e === undefined) {
        e = edgeVertsList.length / 2;
        edgeIndex.set(key, e);
        edgeVertsList.push(v0, v1);
        edgeTrisList.push(t, -1);
      } else {
        edgeTrisList[e * 2 + 1] = t;
      }
      triEdges[t * 3 + s] = e;
    }
  }

  const noise = new Float32Array(count * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = rng() * 2 - 1;

  // As dobras são planejadas sobre a folha já dobrada pelas anteriores (sempre fechadas, 180°).
  const px = new Float32Array(count);
  const py = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    px[i] = flat[i * 2];
    py[i] = flat[i * 2 + 1];
  }
  const folds: Fold[] = [];
  let angle = rng() * Math.PI * 2;
  for (let j = 0; j < FOLDS; j++) {
    angle += (Math.PI * (0.32 + rng() * 0.36)) * (rng() < 0.5 ? 1 : -1);
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < count; i++) {
      cx += px[i];
      cy += py[i];
    }
    cx /= count;
    cy /= count;
    const dist = Array.from({ length: count }, (_, i) => (px[i] - cx) * nx + (py[i] - cy) * ny).sort((a, b) => a - b);
    // a aba que vira é a parte menor: de 40% a 48% dos vértices
    const cut = dist[Math.floor(count * (0.52 + rng() * 0.08))];
    const ax = cx + nx * cut;
    const ay = cy + ny * cut;
    const moving = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const d = (px[i] - ax) * nx + (py[i] - ay) * ny;
      if (d > 0) {
        moving[i] = 1;
        px[i] -= 2 * d * nx;
        py[i] -= 2 * d * ny;
      }
    }
    folds.push({ ax, ay, nx, ny, moving, lift: Math.pow(3, j + 1) });
  }

  const mesh: PaperMesh = {
    count,
    flat,
    noise,
    tris,
    triEdges,
    edgeTris: Int16Array.from(edgeTrisList),
    edgeVerts: Uint16Array.from(edgeVertsList),
    folds,
    residual: new Float32Array(edgeVertsList.length / 2),
    centers: new Float32Array((TAPS + 1) * 2),
    zooms: new Float32Array(TAPS + 1).fill(1),
  };

  // Enquadramento de cada estado: centro da caixa e zoom (a bolinha aparece maior que o tamanho real).
  const frame = newFrame(count);
  const sizes: number[] = [];
  for (let k = 0; k <= TAPS; k++) {
    computeRaw(mesh, k, frame);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < count; i++) {
      minX = Math.min(minX, frame.x[i]);
      maxX = Math.max(maxX, frame.x[i]);
      minY = Math.min(minY, frame.y[i]);
      maxY = Math.max(maxY, frame.y[i]);
    }
    mesh.centers[k * 2] = (minX + maxX) / 2;
    mesh.centers[k * 2 + 1] = (minY + maxY) / 2;
    sizes.push(Math.max(maxX - minX, (maxY - minY) * 1.15));
  }
  const zoom0 = Math.min(2, Math.max(1, (0.72 * PAPER_W) / sizes[0]));
  [zoom0, lerp(zoom0, 1, 0.3), lerp(zoom0, 1, 0.6), lerp(zoom0, 1, 0.88), 1, 1].forEach((z, k) => (mesh.zooms[k] = z));

  // Vincos que ficam: onde o papel amassado mais dobrava.
  computeRaw(mesh, 0, frame);
  const normals = triangleNormals(mesh, frame.x, frame.y, frame.z);
  for (let e = 0; e < mesh.residual.length; e++) {
    const t1 = mesh.edgeTris[e * 2];
    const t2 = mesh.edgeTris[e * 2 + 1];
    if (t2 < 0) continue;
    const dot = normals[t1 * 3] * normals[t2 * 3] + normals[t1 * 3 + 1] * normals[t2 * 3 + 1] + normals[t1 * 3 + 2] * normals[t2 * 3 + 2];
    mesh.residual[e] = smoothstep(1.0, 2.4, Math.acos(Math.max(-1, Math.min(1, dot))));
  }
  return mesh;
}

/** Posições em unidades de papel, sem o giro/zoom/centro do enquadramento. */
function computeRaw(mesh: PaperMesh, p: number, out: Frame, distBuf?: Float32Array, sortBuf?: Float32Array) {
  const { count, flat, noise, folds } = mesh;
  const { x, y, z, layer } = out;
  const { k, t } = stageAt(p);
  const e = easeOut(t);
  const amt = lerp(NOISE[k], NOISE[k + 1], e);
  const round = lerp(ROUND[k], ROUND[k + 1], e);

  for (let i = 0; i < count; i++) {
    x[i] = flat[i * 2];
    y[i] = flat[i * 2 + 1];
    z[i] = 0;
    layer[i] = 0;
  }

  for (let j = 0; j < folds.length; j++) {
    const th = foldAngle(j, p);
    if (th <= 0) continue;
    const f = folds[j];
    const c = Math.cos(th);
    const s = Math.sin(th);
    const flipped = th > Math.PI / 2;
    for (let i = 0; i < count; i++) {
      if (!f.moving[i]) continue;
      const d = (x[i] - f.ax) * f.nx + (y[i] - f.ay) * f.ny;
      const d2 = d * c - z[i] * s;
      z[i] = d * s + z[i] * c;
      x[i] += (d2 - d) * f.nx;
      y[i] += (d2 - d) * f.ny;
      layer[i] = flipped ? f.lift - layer[i] : f.lift + layer[i];
    }
  }

  const amtZ = Math.max(amt, NOISE_Z_REST);
  for (let i = 0; i < count; i++) {
    x[i] += noise[i * 3] * NOISE_XY * amt;
    y[i] += noise[i * 3 + 1] * NOISE_XY * amt;
    z[i] += noise[i * 3 + 2] * NOISE_Z * amtZ;
  }

  if (round > 0.001) {
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < count; i++) {
      cx += x[i];
      cy += y[i];
    }
    cx /= count;
    cy /= count;
    const dist = distBuf ?? new Float32Array(count);
    const sorted = sortBuf ?? new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const dx = x[i] - cx;
      const dy = y[i] - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      dist[i] = d;
      sorted[i] = d;
    }
    sorted.sort();
    const R = sorted[Math.floor(count * 0.62)];
    for (let i = 0; i < count; i++) {
      const r = dist[i];
      if (r < 1e-6) continue;
      const r2 = (r > R ? R + (r - R) * 0.28 : r) * 0.9;
      const f = lerp(1, r2 / r, round);
      x[i] = cx + (x[i] - cx) * f;
      y[i] = cy + (y[i] - cy) * f;
    }
  }
}

function triangleNormals(mesh: PaperMesh, x: ArrayLike<number>, y: ArrayLike<number>, z: ArrayLike<number>, out?: Float32Array) {
  const { tris } = mesh;
  const n = out ?? new Float32Array(tris.length);
  for (let t = 0; t < tris.length / 3; t++) {
    const a = tris[t * 3];
    const b = tris[t * 3 + 1];
    const c = tris[t * 3 + 2];
    const ux = x[b] - x[a];
    const uy = y[b] - y[a];
    const uz = z[b] - z[a];
    const vx = x[c] - x[a];
    const vy = y[c] - y[a];
    const vz = z[c] - z[a];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    n[t * 3] = nx;
    n[t * 3 + 1] = ny;
    n[t * 3 + 2] = nz;
  }
  return n;
}

export interface PaperView {
  /** Centro do papel no canvas, em pixels do canvas. */
  cx: number;
  cy: number;
  /** Pixels do canvas por unidade de papel (a folha lisa tem PAPER_W × PAPER_H). */
  unit: number;
  /** Largura visível do contorno, em pixels do canvas. */
  outline: number;
  crease: number;
  shadow: { dx: number; dy: number; alpha: number };
}

/** Folga de papel em volta da textura: as bordas tremidas da malha nunca caem fora dela. */
const TEX_MARGIN = 0.04;

/** Desenha a folha de caderno com o nome, em `texUnit` pixels por unidade de papel. */
export function paintPaperTexture(name: string, texUnit: number, seed: number): HTMLCanvasElement {
  const m = Math.ceil(TEX_MARGIN * texUnit);
  const w = Math.ceil(PAPER_W * texUnit);
  const h = Math.ceil(PAPER_H * texUnit);
  const canvas = document.createElement("canvas");
  canvas.width = w + 2 * m;
  canvas.height = h + 2 * m;
  const g = canvas.getContext("2d")!;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.translate(m, m);

  // fibra do papel
  const rng = mulberry32(seed ^ 0x5bd1e995);
  g.fillStyle = "rgba(120, 100, 70, 0.05)";
  for (let i = 0; i < 420; i++) {
    const r = (0.4 + rng() * 1.1) * (texUnit / 260);
    g.beginPath();
    g.arc(rng() * w, rng() * h, r, 0, Math.PI * 2);
    g.fill();
  }

  const gap = h / 5.2;
  const lines: number[] = [];
  for (let y = gap * 0.85; y < h - 1; y += gap) lines.push(y);
  g.strokeStyle = RULE;
  g.lineWidth = Math.max(1, h * 0.0065);
  g.beginPath();
  for (const y of lines) {
    g.moveTo(-m, y);
    g.lineTo(w + m, y);
  }
  g.stroke();

  const mx = w * 0.12;
  g.strokeStyle = MARGIN;
  g.lineWidth = Math.max(1, h * 0.008);
  g.beginPath();
  g.moveTo(mx, -m);
  g.lineTo(mx, h + m);
  g.stroke();

  if (name) {
    const baseline = lines.reduce((best, y) => (Math.abs(y - h * 0.66) < Math.abs(best - h * 0.66) ? y : best), lines[0]);
    let size = h * 0.4;
    g.font = `600 ${size}px Caveat, "Segoe Print", cursive`;
    const maxW = (w - mx) * 0.8;
    const measured = g.measureText(name).width;
    if (measured > maxW) {
      size *= maxW / measured;
      g.font = `600 ${size}px Caveat, "Segoe Print", cursive`;
    }
    g.save();
    g.translate(mx + (w - mx) / 2, baseline - h * 0.012);
    g.rotate(-0.045);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.fillStyle = PEN;
    g.globalAlpha = 0.92;
    g.fillText(name, 0, 0);
    // a caneta falha e carrega: uma segunda passada bem leve, deslocada
    g.globalAlpha = 0.28;
    g.fillText(name, size * 0.012, size * 0.009);
    g.restore();
  }
  return canvas;
}

/** Cores com alfa em degraus, prontas: evita montar string de cor a cada triângulo, a cada quadro. */
function alphaSteps(rgb: string, steps = 40) {
  return Array.from({ length: steps + 1 }, (_, i) => `rgba(${rgb}, ${(i / steps).toFixed(3)})`);
}
const INK_STEPS = alphaSteps("27, 23, 18");
const SHADE_STEPS = alphaSteps(SHADE_RGB);
const LIGHT_STEPS = alphaSteps("255, 255, 255");
const step = (table: string[], a: number) => table[Math.max(0, Math.min(table.length - 1, Math.round(a * (table.length - 1))))];

export class PaperRenderer {
  private frame: Frame;
  private sx: Float32Array;
  private sy: Float32Array;
  private normals: Float32Array;
  private area: Float32Array;
  private keys: Float32Array;
  private order: Uint16Array;
  private crease: Float32Array;
  private rest: Float32Array;
  private rank: Uint16Array;
  private distBuf: Float32Array;
  private sortBuf: Float32Array;
  private triCount: number;
  private matrix = new DOMMatrix();
  private pattern: { ctx: CanvasRenderingContext2D; texture: HTMLCanvasElement; value: CanvasPattern | null } | null = null;

  constructor(readonly mesh: PaperMesh) {
    const n = mesh.count;
    this.triCount = mesh.tris.length / 3;
    this.frame = newFrame(n);
    this.sx = new Float32Array(n);
    this.sy = new Float32Array(n);
    this.normals = new Float32Array(this.triCount * 3);
    this.area = new Float32Array(this.triCount);
    this.keys = new Float32Array(this.triCount);
    this.order = new Uint16Array(this.triCount);
    this.rank = new Uint16Array(this.triCount);
    this.crease = new Float32Array(mesh.residual.length);
    this.rest = new Float32Array(mesh.residual.length);
    this.distBuf = new Float32Array(n);
    this.sortBuf = new Float32Array(n);
  }

  /**
   * `p` vai de 0 (amassado) a TAPS (liso). Desenha por cima do que já está no canvas.
   * A textura é a de `paintPaperTexture`, feita com o mesmo `texUnit`.
   */
  draw(ctx: CanvasRenderingContext2D, texture: HTMLCanvasElement, texUnit: number, p: number, view: PaperView) {
    const { mesh, frame, sx, sy, normals, area, keys, order, crease, rest, rank, triCount, matrix } = this;
    const { count, tris, flat } = mesh;
    computeRaw(mesh, p, frame, this.distBuf, this.sortBuf);

    const { k, t } = stageAt(p);
    const e = easeOut(t);
    const rot = (lerp(ROT[k], ROT[k + 1], easeOutBack(t)) * Math.PI) / 180;
    const zoom = lerp(mesh.zooms[k], mesh.zooms[k + 1], e);
    const ccx = lerp(mesh.centers[k * 2], mesh.centers[k * 2 + 2], e);
    const ccy = lerp(mesh.centers[k * 2 + 1], mesh.centers[k * 2 + 3], e);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const s = zoom * view.unit;
    const { x, y, z, layer } = frame;
    for (let i = 0; i < count; i++) {
      const dx = x[i] - ccx;
      const dy = y[i] - ccy;
      sx[i] = view.cx + (dx * cos - dy * sin) * s;
      sy[i] = view.cy + (dx * sin + dy * cos) * s;
      z[i] *= s;
    }

    triangleNormals(mesh, sx, sy, z, normals);
    for (let t3 = 0; t3 < triCount; t3++) {
      const a = tris[t3 * 3];
      const b = tris[t3 * 3 + 1];
      const c = tris[t3 * 3 + 2];
      area[t3] = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]);
      keys[t3] = (layer[a] + layer[b] + layer[c]) / 3 + ((z[a] + z[b] + z[c]) / 3 / view.unit) * 0.5 + t3 * 1e-5;
      order[t3] = t3;
    }
    order.sort((i, j) => keys[i] - keys[j]);
    for (let o = 0; o < triCount; o++) rank[order[o]] = o;

    const openness = smoothstep(TAPS - 2, TAPS, p);
    for (let ei = 0; ei < crease.length; ei++) {
      const t1 = mesh.edgeTris[ei * 2];
      const t2 = mesh.edgeTris[ei * 2 + 1];
      if (t2 < 0) {
        crease[ei] = 0;
        rest[ei] = 0;
        continue;
      }
      const dot = normals[t1 * 3] * normals[t2 * 3] + normals[t1 * 3 + 1] * normals[t2 * 3 + 1] + normals[t1 * 3 + 2] * normals[t2 * 3 + 2];
      const phi = Math.acos(Math.max(-1, Math.min(1, dot)));
      crease[ei] = smoothstep(0.1, 0.85, phi) * 0.85;
      rest[ei] = mesh.residual[ei] * 0.22 * openness;
    }

    // Silhueta: todos os triângulos com a mesma orientação num caminho só. Preenchido de uma vez,
    // ele cobre a união sem somar transparência onde as camadas se sobrepõem.
    const union = new Path2D();
    for (let t3 = 0; t3 < triCount; t3++) {
      const a = tris[t3 * 3];
      let b = tris[t3 * 3 + 1];
      let c = tris[t3 * 3 + 2];
      if (area[t3] < 0) [b, c] = [c, b];
      union.moveTo(sx[a], sy[a]);
      union.lineTo(sx[b], sy[b]);
      union.lineTo(sx[c], sy[c]);
      union.closePath();
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, view.shadow.dx, view.shadow.dy);
    ctx.fillStyle = `rgba(6, 28, 20, ${view.shadow.alpha})`;
    ctx.fill(union);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.lineWidth = view.outline * 2;
    ctx.fill(union);
    ctx.stroke(union);

    if (!this.pattern || this.pattern.ctx !== ctx || this.pattern.texture !== texture) {
      this.pattern = { ctx, texture, value: ctx.createPattern(texture, "no-repeat") };
    }
    const pattern = this.pattern.value;
    const off = Math.ceil(TEX_MARGIN * texUnit);
    const pad = Math.max(0.6, view.unit * 0.0025);
    ctx.lineCap = "round";
    ctx.lineWidth = view.crease;

    for (let o = 0; o < triCount; o++) {
      const t3 = order[o];
      const ia = tris[t3 * 3];
      const ib = tris[t3 * 3 + 1];
      const ic = tris[t3 * 3 + 2];
      const x0 = sx[ia];
      const y0 = sy[ia];
      const x1 = sx[ib];
      const y1 = sy[ib];
      const x2 = sx[ic];
      const y2 = sy[ic];
      // triângulo um tiquinho inflado, para não abrir frestas entre vizinhos (sem alocar Path2D por triângulo)
      const gx = (x0 + x1 + x2) / 3;
      const gy = (y0 + y1 + y2) / 3;
      const dx0 = x0 - gx;
      const dy0 = y0 - gy;
      const dx1g = x1 - gx;
      const dy1g = y1 - gy;
      const dx2g = x2 - gx;
      const dy2g = y2 - gy;
      const l0 = Math.sqrt(dx0 * dx0 + dy0 * dy0) || 1;
      const l1 = Math.sqrt(dx1g * dx1g + dy1g * dy1g) || 1;
      const l2 = Math.sqrt(dx2g * dx2g + dy2g * dy2g) || 1;
      ctx.beginPath();
      ctx.moveTo(x0 + (dx0 / l0) * pad, y0 + (dy0 / l0) * pad);
      ctx.lineTo(x1 + (dx1g / l1) * pad, y1 + (dy1g / l1) * pad);
      ctx.lineTo(x2 + (dx2g / l2) * pad, y2 + (dy2g / l2) * pad);
      ctx.closePath();

      const ar = area[t3];
      if (pattern && Math.abs(ar) > 0.5) {
        // a transformação afim que leva o triângulo da textura até o triângulo na tela
        const u0 = (flat[ia * 2] + PAPER_W / 2) * texUnit + off;
        const v0 = (flat[ia * 2 + 1] + PAPER_H / 2) * texUnit + off;
        const du1 = (flat[ib * 2] + PAPER_W / 2) * texUnit + off - u0;
        const dv1 = (flat[ib * 2 + 1] + PAPER_H / 2) * texUnit + off - v0;
        const du2 = (flat[ic * 2] + PAPER_W / 2) * texUnit + off - u0;
        const dv2 = (flat[ic * 2 + 1] + PAPER_H / 2) * texUnit + off - v0;
        const det = du1 * dv2 - du2 * dv1;
        const dx1 = x1 - x0;
        const dy1 = y1 - y0;
        const dx2 = x2 - x0;
        const dy2 = y2 - y0;
        matrix.a = (dx1 * dv2 - dx2 * dv1) / det;
        matrix.b = (dy1 * dv2 - dy2 * dv1) / det;
        matrix.c = (dx2 * du1 - dx1 * du2) / det;
        matrix.d = (dy2 * du1 - dy1 * du2) / det;
        matrix.e = x0 - matrix.a * u0 - matrix.c * v0;
        matrix.f = y0 - matrix.b * u0 - matrix.d * v0;
        pattern.setTransform(matrix);
        ctx.fillStyle = pattern;
      } else {
        ctx.fillStyle = PAPER;
      }
      ctx.fill();

      let nx = normals[t3 * 3];
      let ny = normals[t3 * 3 + 1];
      let nz = normals[t3 * 3 + 2];
      if (ar < 0) {
        // verso: a tinta aparece só um pouco, espelhada, através do papel
        ctx.fillStyle = "rgba(255, 253, 245, 0.86)";
        ctx.fill();
        ctx.fillStyle = step(SHADE_STEPS, 0.08);
        ctx.fill();
      }
      if (nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const shade = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] - LIGHT[2];
      if (shade < -0.012) {
        ctx.fillStyle = step(SHADE_STEPS, Math.min(0.34, -shade * 0.95));
        ctx.fill();
      } else if (shade > 0.012) {
        ctx.fillStyle = step(LIGHT_STEPS, Math.min(0.42, shade * 1.3));
        ctx.fill();
      }

      for (let s3 = 0; s3 < 3; s3++) {
        const ei = mesh.triEdges[t3 * 3 + s3];
        const ink = crease[ei];
        const mark = rest[ei];
        if (ink < 0.03 && mark < 0.03) continue;
        // cada vinco sai uma vez só, junto do triângulo que fica por cima
        const other = mesh.edgeTris[ei * 2] === t3 ? mesh.edgeTris[ei * 2 + 1] : mesh.edgeTris[ei * 2];
        if (other >= 0 && rank[other] > o) continue;
        const va = mesh.edgeVerts[ei * 2];
        const vb = mesh.edgeVerts[ei * 2 + 1];
        // dobra viva sai em nanquim; a marca que sobra no papel aberto, em cinza-azulado
        ctx.strokeStyle = ink >= mark ? step(INK_STEPS, ink) : step(SHADE_STEPS, mark);
        ctx.beginPath();
        ctx.moveTo(sx[va], sy[va]);
        ctx.lineTo(sx[vb], sy[vb]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
