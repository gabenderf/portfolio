import { subscribeTick } from "../lib/ticker";

/**
 * Fundo da página: folhas off-white sobrepostas, com fogo aceso nas frestas entre uma e outra.
 * Cada folha tem borda, sombra própria e volume em cinza; o calor sai de baixo da borda e esfria até virar papel.
 * CAP limita o calor onde há texto corrido: os tons até ali têm contraste garantido com as duas cores de texto.
 */
type Rgb = [number, number, number];
/** Sombra, meio e luz do papel; depois brasa fraca, chama e núcleo do fogo. Tudo em #rrggbb (cores.css). */
export type Tones = [deep: string, mid: string, high: string, fire1: string, fire2: string, fire3: string];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uScroll, uPress, uKick, uHero, uEnd, uZone, uRing, uRingPow;
uniform vec3 uDeep, uMid, uHigh, uF1, uF2, uF3;
const float S = .3;
const float CAP = .62;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
vec3 burn(vec3 base, float t){
  vec3 c = mix(base, uF1, smoothstep(0., .34, t));
  c = mix(c, uF2, smoothstep(.34, .66, t));
  return mix(c, uF3, smoothstep(.66, 1., t));
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float asp = uRes.x / uRes.y;
  float px = 1.4 / uRes.y;
  vec2 w = uv + vec2(0., -uScroll * .42);
  // As folhas sobem da esquerda para a direita, na mesma diagonal da mesa de telas.
  vec2 p = mat2(.927, -.375, .375, .927) * w;

  // Onde pode haver fogo. Na abertura ele vem de baixo e da direita, longe do texto.
  float wide = smoothstep(.9, 1.4, asp);
  float slope = mix(-uv.y * 1.5 - .16, uv.x * .95 - uv.y * .62 - .05, wide);
  float hero = smoothstep(-.1, .42, slope) * uHero;
  float near = exp(-dot(uv - uPointer, uv - uPointer) * 7.) * uPress;
  float n = noise(p * vec2(3.2, 5.) + vec2(uTime * .10, -uTime * .42)) * .62 + noise(p * vec2(7., 11.) + vec2(-uTime * .2, -uTime * .8)) * .38;
  // Fora dela, brasas que passeiam pelas bordas, mais o calor do cursor e o do fim da página.
  float drift = smoothstep(.5, .78, noise(p * vec2(1.1, 1.7) + vec2(uTime * .05, -uTime * .03)));
  float rest = CAP * max(near, max(uEnd * smoothstep(-.25, .35, uv.x * .5 - uv.y * .7), max(drift * .8, uZone * (.62 + .5 * n))));
  // Onda de calor que se abre do centro quando uma placa das regras é atravessada.
  float ring = length(uv * vec2(.8, 1.)) - uRing;
  float r2 = ring * ring;
  float wave = exp(-r2 * 14.) * uRingPow;
  rest = max(rest, CAP * min(1., wave * 1.5));
  // Na última placa não há texto corrido na tela: o fogo passa do teto e engrossa, como na abertura.
  float gate = clamp(uRingPow - 1., 0., 1.) * exp(-r2 * 5.);
  rest = max(rest, gate * (.9 + .5 * n));
  float heat = max(hero * (.85 + .6 * n), rest);
  float top = max(CAP, max(smoothstep(0., .25, hero), gate));
  float qScale = mix(20., 5., clamp(max(hero, gate), 0., 1.)) * (.5 + 1.25 * n);
  float heat112 = heat * 1.12;
  float rimHeat = .7 * min(heat, 1.);
  float t13 = uTime * .13;
  float t19 = uTime * .19;

  // 5 folhas (k+2 até k-2): com uKick >= -0.45 a folha k+3 fica sempre atrás de k+2,
  // sem ramificações no laço (compila 25% mais rápido em D3D11/ANGLE e evita divergência de warp).
  float k = floor(p.y * 3.3333333);
  vec3 col = uMid;
  for (int i = 0; i < 5; i++) {
    float j = k + 2. - float(i);
    float r = hash(vec2(j, 7.31));
    float x = p.x + r * 9.;
    float a1 = x * 1.35 + t13 + r * 6.28;
    float a2 = x * 2.9 - t19 + r * 12.;
    float edge = (j + .5 + .62 * sin(a1) + .2 * sin(a2) + uKick * (.5 + r)) * S - near * .05 * (.5 + r);
    float d = p.y - edge;
    float o = max(d, 0.);
    // fora da folha: sombra e, por cima dela, o calor que escapa da fresta
    vec3 under = mix(col, uDeep, .62 * exp(-o * 34.) + .3 * exp(-o * 9.));
    float q = o * qScale;
    under = burn(under, clamp(heat112 * exp(-q * q * 1.3 - q * .35), 0., top));
    // a folha: clara na borda, cinza conforme mergulha sob a próxima; burn(sheet, .34) === uF1
    float s = max(-d, 0.);
    float slant = .837 * cos(a1) + .58 * cos(a2);
    vec3 sheet = mix(uHigh, uMid, clamp(smoothstep(0., .45, s) * .85 + slant * .2, 0., 1.));
    sheet = mix(sheet, uF1, rimHeat * exp(-s * 26.));
    col = mix(under, sheet, smoothstep(px, -px, d));
  }
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  gl_FragColor = vec4(col + g / 140., 1.);
}`;

/** Fração da resolução em que o fundo é desenhado: o movimento é lento e o alívio na placa de vídeo é grande. */
const SCALE = 0.8;

export interface Waves {
  tone: (tones: Tones) => void;
  stop: () => void;
}

export function startWaves(canvas: HTMLCanvasElement, tones: Tones, still: boolean): Waves | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);

  // O driver compila em paralelo: espera sem bloquear a entrada nem a hidratação.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let running: Waves | null = null;
  let wanted = tones;
  let timer = 0;
  const check = () => {
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      timer = window.setTimeout(check, 50);
      return;
    }
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) running = run(canvas, gl, program, wanted, still);
    else console.error(gl.getProgramInfoLog(program));
  };
  timer = window.setTimeout(check, 50);
  return {
    tone: (t) => {
      wanted = t;
      running?.tone(t);
    },
    stop: () => {
      clearTimeout(timer);
      running?.stop();
    },
  };
}

/** Onde está a onda de calor da travessia: uma por placa, e a última, maior, abre a passagem para o contato (rules.css). */
function heatRing(boxTop: number, boxHeight: number, vh: number, lag: number): [radius: number, power: number] {
  const travel = boxHeight - vh;
  if (travel < vh * 2) return [0, 0];
  const passed = ((lag - boxTop) / travel) * STEPS - 1.3;
  if (passed < 0) return [0, 0];
  const last = passed >= 3;
  const t = last ? (passed - 3) / 1.5 : (passed % 1) / 0.75;
  if (t >= 1) return [0, 0];
  return [t * (last ? 1.5 : 1.1), Math.sin(Math.PI * Math.sqrt(t)) * (last ? 2 : 0.7)];
}
/** Comprimento da travessia em passos, igual a --passos em rules.css. */
const STEPS = 5.2;

function run(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, program: WebGLProgram, tones: Tones, still: boolean): Waves {
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const at = { res: u("uRes"), pointer: u("uPointer"), time: u("uTime"), scroll: u("uScroll"), press: u("uPress"), kick: u("uKick"), hero: u("uHero"), end: u("uEnd"), zone: u("uZone"), ring: u("uRing"), ringPow: u("uRingPow") };
  const colors = ["uDeep", "uMid", "uHigh", "uF1", "uF2", "uF3"].map(u);
  const paint = (t: Tones) => t.forEach((hex, i) => gl.uniform3fv(colors[i], rgb(hex)));

  const pointer = { x: 0.4, y: 0.1, tx: 0.4, ty: 0.1, press: 0, want: 0 };
  let vw = window.innerWidth;
  let vh = window.innerHeight || 1;
  let docHeight = document.documentElement.scrollHeight;
  let scroll = window.scrollY;
  let kick = 0;
  let zone = 0;
  let inZone = false;
  let inCrossing = false;
  let crossingTop = 0;
  let crossingHeight = 0;
  const crossing = document.querySelector<HTMLElement>("[data-travessia]");
  let last = performance.now();
  let unsubTick: (() => void) | null = null;

  const measureDoc = () => {
    docHeight = document.documentElement.scrollHeight;
  };
  const measureCrossing = () => {
    if (!crossing || !inCrossing) return;
    const r = crossing.getBoundingClientRect();
    crossingTop = r.top + window.scrollY;
    crossingHeight = r.height;
    docHeight = document.documentElement.scrollHeight;
  };

  const draw = (now: number, y: number) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    kick += ((y - scroll) / vh - kick) * Math.min(1, dt * 5);
    scroll += (y - scroll) * Math.min(1, dt * 9);
    const ease = Math.min(1, dt * 5);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    pointer.press += (pointer.want - pointer.press) * Math.min(1, dt * 2.4);
    const left = (docHeight - vh - scroll) / vh;
    gl.uniform1f(at.time, still ? 12 : now / 1000);
    gl.uniform1f(at.scroll, still ? 0 : scroll / vh);
    gl.uniform1f(at.kick, still ? 0 : Math.max(-0.45, Math.min(0.6, kick * 0.5)));
    gl.uniform1f(at.hero, Math.max(0, 1 - (still ? y : scroll) / vh / 0.7));
    gl.uniform1f(at.end, Math.max(0, 1 - left));
    zone = still ? Number(inZone) : zone + (Number(inZone) - zone) * Math.min(1, dt * 1.8);
    gl.uniform1f(at.zone, zone);
    const [ring, pow] = still || !inCrossing ? [0, 0] : heatRing(crossingTop - y, crossingHeight, vh, y - scroll);
    gl.uniform1f(at.ring, ring);
    gl.uniform1f(at.ringPow, pow);
    gl.uniform1f(at.press, pointer.press);
    gl.uniform2f(at.pointer, pointer.x, pointer.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const resize = () => {
    vw = window.innerWidth;
    vh = window.innerHeight || 1;
    const scale = SCALE * Math.min(1, 1440 / vw);
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.res, canvas.width, canvas.height);
    measureDoc();
    measureCrossing();
    draw(performance.now(), window.scrollY);
  };
  const move = (e: PointerEvent) => {
    pointer.tx = (e.clientX - vw * 0.5) / vh;
    pointer.ty = -(e.clientY - vh * 0.5) / vh;
    pointer.want = 1;
  };
  const leave = () => (pointer.want = 0);

  const settled = still ? new IntersectionObserver(() => draw(performance.now(), window.scrollY), { threshold: [0, 0.3, 0.6, 1] }) : null;

  const warm = new IntersectionObserver(
    ([e]) => {
      inZone = e.isIntersecting;
      if (still) draw(performance.now(), window.scrollY);
    },
    { rootMargin: "-25% 0px" },
  );
  const grid = document.querySelector("[data-brasa]");
  if (grid) warm.observe(grid);

  const crossObs = crossing
    ? new IntersectionObserver(
        ([e]) => {
          inCrossing = e.isIntersecting;
          if (inCrossing) measureCrossing();
        },
        { rootMargin: "400px 0px" },
      )
    : null;
  if (crossing) crossObs?.observe(crossing);

  const docResize = new ResizeObserver(() => {
    measureDoc();
    if (inCrossing) measureCrossing();
  });
  docResize.observe(document.documentElement);

  paint(tones);
  resize();
  canvas.dataset.on = "";
  window.addEventListener("resize", resize);
  const top = document.querySelector(".hero");
  if (top) settled?.observe(top);
  if (!still) {
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    unsubTick = subscribeTick(draw);
  }
  return {
    tone: (t) => {
      paint(t);
      draw(performance.now(), window.scrollY);
    },
    stop: () => {
      unsubTick?.();
      settled?.disconnect();
      warm.disconnect();
      crossObs?.disconnect();
      docResize.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    },
  };
}
