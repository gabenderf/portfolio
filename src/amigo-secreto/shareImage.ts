/**
 * A imagem de "Salvar quem eu tirei": a mesma cena da tela, desenhada num canvas de
 * 1080 × 1440 (sem capturar o DOM, que falha em alguns celulares).
 */
import { drawIcon, drawLettering, drawLights, drawTwine, INK, lightsModel, patternTile, PINE } from "./art";
import { COMBINADO, EVENTO, SEGREDO } from "./config";
import { FONT_BODY, loadFonts } from "./fonts";
import { buildMesh, PAPER_W, PaperRenderer, paintPaperTexture, TAPS } from "./paper";

const W = 1080;
const H = 1440;
const CREAM = "#FFF4DA";
const GOLD = "#FFC94A";
const RED = "#E5383B";

function spacedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cursor = x - total / 2;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, cursor, y);
    cursor += widths[i] + spacing;
  });
}

/** Retângulo com um raio por canto: superior esquerdo, superior direito, inferior direito, inferior esquerdo. */
function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, [a, b, c, d]: number[]) {
  ctx.beginPath();
  ctx.moveTo(x + a, y);
  ctx.arcTo(x + w, y, x + w, y + h, b);
  ctx.arcTo(x + w, y + h, x, y + h, c);
  ctx.arcTo(x, y + h, x, y, d);
  ctx.arcTo(x, y, x + w, y, a);
  ctx.closePath();
}

/**
 * A etiqueta do combinado com as medidas do CSS (`.as-tag`) vezes `s`, que é quantos pixels da
 * imagem valem um pixel da tela. Fica centrada em `cx` a partir de `top`; devolve onde termina.
 */
function drawGiftTag(ctx: CanvasRenderingContext2D, cx: number, top: number, s: number): number {
  const rem = 16 * s;
  const border = 3 * s;
  const pad = { top: 0.55 * rem, right: 1.1 * rem, bottom: 0.6 * rem, left: 2.15 * rem };
  const icon = 1.75 * rem;
  const gap = 0.55 * rem;
  const rowGap = 0.3 * rem;
  const shadow = 5 * s;
  const labelFont = FONT_BODY(rem, 500);
  const valueSize = 1.12 * rem;
  const valueFont = FONT_BODY(valueSize, 700);

  // Mesma conta da linha do CSS (line-height 1.2): a caixa da linha, centrada no ícone.
  const lineBox = (font: string, size: number) => {
    ctx.font = font;
    const m = ctx.measureText("Hg");
    const ascent = m.fontBoundingBoxAscent ?? size * 0.8;
    const descent = m.fontBoundingBoxDescent ?? size * 0.2;
    const half = (size * 1.2 - ascent - descent) / 2;
    return { above: ascent + half, below: descent + half };
  };
  const label = lineBox(labelFont, rem);
  const value = lineBox(valueFont, valueSize);
  const above = Math.max(label.above, value.above);
  const below = Math.max(label.below, value.below);

  const rows = COMBINADO.map((item) => {
    ctx.font = labelFont;
    const labelWidth = ctx.measureText(`${item.rotulo} `).width;
    ctx.font = valueFont;
    return { item, labelWidth, width: icon + gap + labelWidth + ctx.measureText(item.valor).width };
  });
  const w = border * 2 + pad.left + Math.max(...rows.map((r) => r.width)) + pad.right;
  const h = border * 2 + pad.top + rows.length * icon + (rows.length - 1) * rowGap + pad.bottom;
  const radii = [15, 16, 17, 13].map((r) => r * s);

  ctx.save();
  ctx.translate(cx, top + h / 2);
  ctx.rotate((-2 * Math.PI) / 180);
  const x0 = -w / 2;
  const y0 = -h / 2;

  ctx.fillStyle = INK;
  roundedRect(ctx, x0, y0 + shadow, w, h, radii);
  ctx.fill();
  // o traço do canvas fica no meio da linha: recua meia espessura para a borda ficar por dentro
  roundedRect(ctx, x0 + border / 2, y0 + border / 2, w - border, h - border, radii);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = border;
  ctx.stroke();

  const holeX = x0 + 1.15 * rem;
  ctx.beginPath();
  ctx.arc(holeX, 0, 0.4 * rem - 1.25 * s, 0, Math.PI * 2);
  ctx.fillStyle = PINE;
  ctx.fill();
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
  drawTwine(ctx, holeX, 0, s);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  rows.forEach((row, i) => {
    const mid = y0 + border + pad.top + icon / 2 + i * (icon + rowGap);
    const x = x0 + border + pad.left;
    drawIcon(ctx, row.item.icone, x, mid - icon / 2, icon);
    const baseline = mid + (above - below) / 2;
    ctx.font = labelFont;
    ctx.fillStyle = INK;
    ctx.fillText(`${row.item.rotulo} `, x + icon + gap, baseline);
    ctx.font = valueFont;
    ctx.fillStyle = RED;
    ctx.fillText(row.item.valor, x + icon + gap + row.labelWidth, baseline);
  });
  ctx.restore();

  const tilt = (w / 2) * Math.sin((2 * Math.PI) / 180);
  return top + h + shadow + tilt;
}

export async function makeShareImage(giver: string, receiver: string, seed: number): Promise<Blob> {
  const combinado = COMBINADO.map((c) => `${c.rotulo} ${c.valor}`).join(" ");
  await loadFonts(giver + receiver + "você tirou" + combinado + SEGREDO);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");

  ctx.fillStyle = PINE;
  ctx.fillRect(0, 0, W, H);
  const pattern = ctx.createPattern(patternTile(2), "repeat");
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
  }
  const vignette = ctx.createRadialGradient(W / 2, H * 0.52, H * 0.3, W / 2, H * 0.52, H * 0.85);
  vignette.addColorStop(0, "rgba(6, 28, 20, 0)");
  vignette.addColorStop(1, "rgba(6, 28, 20, 0.55)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  const lightScale = 2.3;
  drawLights(ctx, lightsModel(W / lightScale), lightScale);

  ctx.fillStyle = GOLD;
  ctx.font = FONT_BODY(30, 700);
  ctx.textBaseline = "alphabetic";
  spacedText(ctx, `${EVENTO.nome} · ${EVENTO.edicao}`.toUpperCase(), W / 2, 296, 5);

  let size = 124;
  ctx.font = `${size}px Chewy`;
  const maxWidth = W * 0.86;
  const measured = ctx.measureText(`${giver},`).width * 1.08;
  if (measured > maxWidth) size *= maxWidth / measured;
  drawLettering(ctx, `${giver},`, seed, W / 2, 410, size, CREAM);

  ctx.fillStyle = CREAM;
  ctx.font = FONT_BODY(50, 700);
  ctx.textAlign = "center";
  ctx.fillText("você tirou:", W / 2, 492);

  const unit = 780 / PAPER_W;
  new PaperRenderer(buildMesh(seed)).draw(ctx, paintPaperTexture(receiver, unit, seed), unit, TAPS, {
    cx: W / 2,
    cy: 806,
    unit,
    outline: 7,
    crease: 2.8,
    shadow: { dx: 0, dy: 18, alpha: 0.3 },
  });

  const tagBottom = drawGiftTag(ctx, W / 2, 1120, 2.25);

  ctx.fillStyle = CREAM;
  ctx.globalAlpha = 0.9;
  ctx.font = FONT_BODY(36, 500);
  ctx.textAlign = "center";
  ctx.fillText(SEGREDO, W / 2, tagBottom + 58);
  ctx.globalAlpha = 1;

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("falha ao gerar a imagem"))), "image/png"));
}
