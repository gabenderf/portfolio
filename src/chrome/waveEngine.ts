/**
 * Motor de ondas (canvas de fundo): ruído de Perlin + deslocamento por cursor com mola.
 * Otimizado com TypedArrays contíguos, canvas opaco (alpha: false), brilho por GPU transform
 * e sem invalidação de estilo no :root. Visual e física idênticos ao original.
 */
import { waveState } from "./waveState";

const P = [151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180];
const GRAD_X = [1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0];
const GRAD_Y = [1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1];
const BG_COLOR = "#13151a";

// Tabela trigonométrica de 2048 pontos (erro < 0.02 px): elimina ~5.000 chamadas a Math.cos/Math.sin por quadro.
const TRIG_MASK = 2047;
const RAD_TO_LUT = 2048 / (Math.PI * 2);
const COS_LUT = new Float32Array(2048);
const SIN_LUT = new Float32Array(2048);
for (let i = 0; i < 2048; i++) {
  const a = (i / 2048) * Math.PI * 2;
  COS_LUT[i] = Math.cos(a);
  SIN_LUT[i] = Math.sin(a);
}

/**
 * @param canvas canvas de fundo
 * @param glowEl camada de brilho radial movida por GPU transform (translate3d)
 * @param zones  áreas em que as ondas ficam ativas (main e rodapé); fora delas o loop pausa
 * @returns função de limpeza (remove listeners, observers e cancela o rAF)
 */
export function createWaveEngine(canvas: HTMLCanvasElement, glowEl: HTMLElement | null, zones: Element[]): () => void {
  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true }) ?? canvas.getContext("2d");
  if (!ctx) return () => {};
  ctx.lineCap = "round";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;

  // Tabelas planas de Perlin 2D (sem objetos Grad nem chamadas de método no inner loop)
  const perm = new Uint8Array(512);
  const gradX = new Int8Array(512);
  const gradY = new Int8Array(512);
  {
    let seed = Math.random();
    if (seed > 0 && seed < 1) seed *= 65536;
    seed = Math.floor(seed);
    if (seed < 256) seed |= seed << 8;
    for (let i = 0; i < 256; i++) {
      const v = i & 1 ? P[i] ^ (seed & 255) : P[i] ^ ((seed >> 8) & 255);
      const gi = v % 12;
      perm[i] = perm[i + 256] = v;
      gradX[i] = gradX[i + 256] = GRAD_X[gi];
      gradY[i] = gradY[i + 256] = GRAD_Y[gi];
    }
  }

  const mouse = {
    x: innerWidth * 0.5,
    y: innerHeight * 0.62,
    lx: 0,
    ly: 0,
    sx: innerWidth * 0.5,
    sy: innerHeight * 0.62,
    v: 0,
    vs: 0,
    a: 0,
    set: false,
    glowDirty: false,
  };
  const strokeColor = "rgba(168, 196, 230, 0.42)";

  let dpr = 1;
  let quality = innerWidth < 768 ? 1.45 : 1;
  let ampScale = 1;
  let gapScale = 1;
  let width = 0;
  let height = 0;
  let numLines = 0;
  let numPts = 0;

  // Buffers planos por coluna/linha/ponto
  let colX = new Float32Array(0);
  let rowY = new Float32Array(0);
  let rowSin = new Float32Array(0);
  let rowNy = new Float32Array(0);
  let curX = new Float32Array(0);
  let curY = new Float32Array(0);
  let curVx = new Float32Array(0);
  let curVy = new Float32Array(0);
  let outX = new Float32Array(0);
  let outY = new Float32Array(0);

  let raf = 0;
  let running = false;
  let destroyed = false;
  let visorOpen = false;
  let lastT = 0;
  let burst = 0;
  let lastEnergyQ = -1;
  let slowFrames = 0;
  let fastFrames = 0;
  const active = new Set<Element>();

  function setLines() {
    let xGap = 12 * gapScale * quality;
    let yGap = 38 * gapScale * quality;
    const oWidth = width + 50;
    const oHeight = height + 30;
    let totalLines = Math.ceil(oWidth / xGap);
    let totalPoints = Math.ceil(oHeight / yGap);
    if (totalLines > 130) {
      xGap *= totalLines / 130;
      totalLines = 130;
    }
    if (totalPoints > 90) {
      yGap *= totalPoints / 90;
      totalPoints = 90;
    }
    numLines = totalLines + 1;
    numPts = totalPoints + 1;
    const xStart = (width - xGap * totalLines) / 2;
    const yStart = (height - yGap * totalPoints) / 2;

    colX = new Float32Array(numLines);
    for (let i = 0; i < numLines; i++) colX[i] = xStart + xGap * i;

    rowY = new Float32Array(numPts);
    for (let j = 0; j < numPts; j++) rowY[j] = yStart + yGap * j;

    rowSin = new Float32Array(numPts);
    rowNy = new Float32Array(numPts);

    const total = numLines * numPts;
    curX = new Float32Array(total);
    curY = new Float32Array(total);
    curVx = new Float32Array(total);
    curVy = new Float32Array(total);
    outX = new Float32Array(numPts);
    outY = new Float32Array(numPts);
  }

  function rebuild(preserveDpr?: boolean) {
    width = window.innerWidth;
    height = window.innerHeight;
    ampScale = 1;
    gapScale = 1;
    if (width < 480) {
      ampScale = 0.5;
      gapScale = 1.4;
    } else if (width < 768) {
      ampScale = 0.7;
      gapScale = 1.2;
    } else if (width > 1200) {
      const s = width / 1200;
      gapScale = 1 + 1.3 * (s - 1);
      ampScale = 0.9;
    }
    const cap = Math.min(window.devicePixelRatio || 1, 1.75);
    if (!preserveDpr) dpr = cap;
    else dpr = Math.min(cap, Math.max(1, dpr));
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.lineCap = "round";
    setLines();
    root.classList.toggle("q-low", quality > 1.25);
  }

  function degrade() {
    if (dpr > 1.05) {
      dpr = Math.max(1, dpr - 0.25);
      rebuild(true);
      return;
    }
    if (quality < 1.8) {
      quality = Math.min(1.8, quality * 1.35);
      rebuild(true);
    }
  }

  function recover() {
    const cap = Math.min(window.devicePixelRatio || 1, 1.75);
    if (quality > 1.05) {
      quality = 1;
      rebuild(true);
      return;
    }
    if (dpr < cap - 0.05) {
      dpr = Math.min(cap, dpr + 0.25);
      rebuild(true);
    }
  }

  function drawFrame(t: number, step: number) {
    const c = ctx!;
    const amp = 16 * ampScale * (reduce.matches ? 0.25 : 1);
    const ampX = amp * 0.85;
    const ampY = amp * 1.15;
    const freqX = 0.0012 * 0.7;
    const freqY = 0.001 * 0.7;
    const tSpeedX = t * 0.018;
    const tSpeedY = t * 0.008;
    const tSin = t * 0.0008;
    const tensionStep = 0.006 * step;
    const twoStep = 2 * step;
    const maxCursor = 32 * 1.35;
    const negMaxCursor = -maxCursor;
    const cursorOn = !reduce.matches && mouse.set;
    const fPow = Math.pow(0.93, step);
    const smoothLerp = 1 - Math.pow(0.94, step);

    // Atualiza brilho radial na GPU (no máximo 1x por frame)
    if (mouse.glowDirty && glowEl) {
      mouse.glowDirty = false;
      glowEl.style.transform = `translate3d(${mouse.x.toFixed(1)}px,${mouse.y.toFixed(1)}px,0)`;
    }

    mouse.sx += (mouse.x - mouse.sx) * smoothLerp;
    mouse.sy += (mouse.y - mouse.sy) * smoothLerp;
    const mdx = mouse.x - mouse.lx;
    const mdy = mouse.y - mouse.ly;
    const distM = Math.sqrt(mdx * mdx + mdy * mdy);
    mouse.v = distM;
    mouse.vs += (distM - mouse.vs) * smoothLerp;
    if (mouse.vs > 100) mouse.vs = 100;
    mouse.lx = mouse.x;
    mouse.ly = mouse.y;
    if (distM > 0.01) mouse.a = Math.atan2(mdy, mdx);

    // Propaga energia para o spotlight em memória (zero escrita no :root)
    const energy = Math.min(1, mouse.vs / 42);
    const energyQ = Math.round(energy * 50);
    if (energyQ !== lastEnergyQ) {
      lastEnergyQ = energyQ;
      waveState.energy = energyQ / 50;
      waveState.notify?.();
    }
    if (mouse.set && !waveState.spotOn) {
      waveState.spotOn = true;
      waveState.notify?.();
    }

    const msx = mouse.sx;
    const msy = mouse.sy;
    const reach = mouse.vs * 1.4 > 240 ? mouse.vs * 1.4 : 240;
    const reachSq = reach * reach;
    const invReach = 1 / reach;
    const impulseBase = reach * (mouse.vs + 14) * 0.00045 * step;
    const impX = Math.cos(mouse.a) * impulseBase;
    const impY = Math.sin(mouse.a) * impulseBase;
    const hasBurst = burst > 0.02;
    const burstScale = burst * 16 * step;

    // Pré-calcula termos dependentes apenas de Y (25 iterações em vez de ~2.600)
    for (let j = 0; j < numPts; j++) {
      const py = rowY[j];
      rowSin[j] = Math.sin(py * 0.0025 + tSin) * 0.5;
      rowNy[j] = (py + tSpeedY) * freqY;
    }

    c.fillStyle = BG_COLOR;
    c.fillRect(0, 0, width, height);
    c.beginPath();
    c.strokeStyle = strokeColor;
    c.lineWidth = width < 480 ? 1.2 : 1.4;

    const lastJ = numPts - 1;
    for (let i = 0; i < numLines; i++) {
      const px = colX[i];
      const nx = (px + tSpeedX) * freqX;
      const X0 = Math.floor(nx);
      const fx = nx - X0;
      const X = X0 & 255;
      const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
      const fx1 = fx - 1;
      const dx = px - msx;
      const colNearCursor = cursorOn && dx > -reach && dx < reach;
      const dxSq = dx * dx;
      const baseIdx = i * numPts;

      for (let j = 0; j < numPts; j++) {
        // Perlin 2D inline (sem chamadas de função nem objetos)
        const ny = rowNy[j];
        const Y0 = Math.floor(ny);
        const fy = ny - Y0;
        const Y = Y0 & 255;
        const fy1 = fy - 1;
        const py0 = perm[Y];
        const py1 = perm[Y + 1];
        const i00 = X + py0;
        const i01 = X + py1;
        const i10 = i00 + 1;
        const i11 = i01 + 1;
        const n00 = gradX[i00] * fx + gradY[i00] * fy;
        const n01 = gradX[i01] * fx + gradY[i01] * fy1;
        const n10 = gradX[i10] * fx1 + gradY[i10] * fy;
        const n11 = gradX[i11] * fx1 + gradY[i11] * fy1;
        const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
        const lerp0 = n00 + u * (n10 - n00);
        const lerp1 = n01 + u * (n11 - n01);
        const nVal = lerp0 + v * (lerp1 - lerp0);

        const angle = nVal * 5.2 + rowSin[j];
        const lut = ((angle * RAD_TO_LUT) | 0) & TRIG_MASK;
        const wx = COS_LUT[lut] * ampX;
        const wy = SIN_LUT[lut] * ampY;

        const idx = baseIdx + j;
        let pcx = curX[idx];
        let pcy = curY[idx];
        let pvx = curVx[idx];
        let pvy = curVy[idx];

        let inReach = false;
        if (colNearCursor) {
          const dy = rowY[j] - msy;
          const d2 = dxSq + dy * dy;
          if (d2 < reachSq && d2 > 1e-6) {
            inReach = true;
            const dist = Math.sqrt(d2);
            const s = 1 - dist * invReach;
            const f = s * s * (3 - 2 * s);
            pvx += impX * f;
            pvy += impY * f;
            if (hasBurst) {
              const radial = (s * burstScale) / dist;
              pvx += dx * radial;
              pvy += dy * radial;
            }
          }
        }

        if (inReach || pcx !== 0 || pcy !== 0 || pvx !== 0 || pvy !== 0) {
          pvx = (pvx - pcx * tensionStep) * fPow;
          pvy = (pvy - pcy * tensionStep) * fPow;
          pcx += pvx * twoStep;
          pcy += pvy * twoStep;
          if (pcx > maxCursor) pcx = maxCursor;
          else if (pcx < negMaxCursor) pcx = negMaxCursor;
          if (pcy > maxCursor) pcy = maxCursor;
          else if (pcy < negMaxCursor) pcy = negMaxCursor;
          // Zera resíduos imperceptíveis para pular integração de mola nos quadros seguintes
          if (pcx > -0.004 && pcx < 0.004 && pcy > -0.004 && pcy < 0.004 && pvx > -0.002 && pvx < 0.002 && pvy > -0.002 && pvy < 0.002) {
            pcx = 0;
            pcy = 0;
            pvx = 0;
            pvy = 0;
          }
          curX[idx] = pcx;
          curY[idx] = pcy;
          curVx[idx] = pvx;
          curVy[idx] = pvy;
        }

        outX[j] = px + wx + pcx;
        outY[j] = rowY[j] + wy + pcy;
      }

      c.moveTo(outX[0], outY[0]);
      for (let j = 1; j < lastJ; j++) {
        const ax = outX[j];
        const ay = outY[j];
        c.quadraticCurveTo(ax, ay, (ax + outX[j + 1]) * 0.5, (ay + outY[j + 1]) * 0.5);
      }
      c.lineTo(outX[lastJ], outY[lastJ]);
    }
    c.stroke();

    if (burst > 0) {
      burst *= Math.pow(0.9, step);
      if (burst < 0.001) burst = 0;
    }
  }

  function tick(t: number) {
    if (!running) return;
    const dt = lastT ? Math.min(34, t - lastT) : 16.67;
    lastT = t;
    const start = performance.now();
    drawFrame(t, dt / 16.67);
    const cost = performance.now() - start;
    if (cost > 12) {
      slowFrames++;
      fastFrames = 0;
    } else if (cost < 5) {
      fastFrames++;
      slowFrames = 0;
    } else {
      slowFrames = 0;
      fastFrames = 0;
    }
    if (slowFrames > 12) {
      slowFrames = 0;
      fastFrames = 0;
      degrade();
    } else if (fastFrames > 90) {
      fastFrames = 0;
      recover();
    }
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (running || reduce.matches) return;
    running = true;
    lastT = 0;
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  function syncRun() {
    if (active.size && !document.hidden && !reduce.matches && !visorOpen) start();
    else stop();
  }

  const zoneObs = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) active.add(e.target);
        else active.delete(e.target);
      }
      syncRun();
      if (reduce.matches && active.size) drawFrame(800, 0);
    },
    { threshold: 0 },
  );
  zones.forEach((z) => zoneObs.observe(z));

  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (destroyed) return;
      rebuild();
      if (!running) drawFrame(800, 0);
    }, 80);
  };
  const onPointerMove = (e: PointerEvent) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.glowDirty = true;
    if (!mouse.set) {
      mouse.sx = mouse.x;
      mouse.sy = mouse.y;
      mouse.lx = mouse.x;
      mouse.ly = mouse.y;
      mouse.set = true;
    }
    // Se o loop estiver parado (reduce-motion), ainda atualiza o brilho suave sob o ponteiro
    if (!running && glowEl && !visorOpen) {
      mouse.glowDirty = false;
      glowEl.style.transform = `translate3d(${mouse.x.toFixed(1)}px,${mouse.y.toFixed(1)}px,0)`;
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    if ((e.target as Element | null)?.closest?.("input, textarea, select")) return;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    burst = 1;
  };
  const onReduceChange = () => {
    if (reduce.matches) {
      stop();
      drawFrame(800, 0);
    } else syncRun();
  };
  const onVisor = (e: Event) => {
    visorOpen = Boolean((e as CustomEvent<{ open?: boolean }>).detail?.open);
    syncRun();
  };
  const onContentReady = () => {
    const foot = document.getElementById("contato");
    if (foot) zoneObs.observe(foot);
  };

  document.addEventListener("visibilitychange", syncRun);
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("portfolio:visor", onVisor);
  window.addEventListener("portfolio:content-ready", onContentReady);
  reduce.addEventListener("change", onReduceChange);

  rebuild();
  mouse.lx = mouse.x;
  mouse.ly = mouse.y;
  if (reduce.matches) drawFrame(800, 0);
  else start();

  return () => {
    destroyed = true;
    stop();
    clearTimeout(resizeTimer);
    zoneObs.disconnect();
    document.removeEventListener("visibilitychange", syncRun);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("portfolio:visor", onVisor);
    window.removeEventListener("portfolio:content-ready", onContentReady);
    reduce.removeEventListener("change", onReduceChange);
    root.classList.remove("q-low");
  };
}
