// Gera o build de demonstração do Hope SaaS e copia para public/demo/hope.
//
// Uso: npm run build:hope-demo  (espera o repositório em ../plataforma-hope/hope-saas,
// ou o caminho em HOPE_SAAS_DIR).
//
// O build sai em modo demo (dados gerados no navegador, login sem senha) e com as
// variáveis do Supabase forçadas a vazio: variáveis do processo têm prioridade sobre
// os arquivos .env*.local, então nada de URL ou chave real entra no bundle.
// Ao final, o script confere o resultado e falha se encontrar algo suspeito.
import { execSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const src = resolve(process.env.HOPE_SAAS_DIR ?? join(root, "..", "plataforma-hope", "hope-saas"));
const out = join(src, "dist-portfolio");
const dest = join(root, "public", "demo", "hope");
const BASE = "/demo/hope/";

if (!existsSync(join(src, "package.json"))) {
  console.error(`hope-saas não encontrado em ${src}. Defina HOPE_SAAS_DIR.`);
  process.exit(1);
}

const env = {
  ...process.env,
  VITE_DATA_SOURCE: "demo",
  VITE_AUTH_MODE: "demo",
  VITE_ALLOW_DEMO_IN_PRODUCTION: "true",
  VITE_SUPABASE_URL: "",
  VITE_SUPABASE_ANON_KEY: "",
  VITE_TURNSTILE_SITE_KEY: "",
};

execSync(`npx vite build --mode portfolio --base ${BASE} --outDir dist-portfolio --emptyOutDir --sourcemap false`, {
  cwd: src,
  env,
  stdio: "inherit",
});

// Autoria nos dados de demonstração: nome próprio seguido de "(demonstração)" vira "Liderança".
const authorName = /(?!Você)\p{Lu}\p{Ll}+ \(demonstração\)/gu;

// Conferência: nenhum sourcemap, nenhuma URL de projeto Supabase, nenhum JWT.
const suspicious = [/[a-z0-9]{15,}\.supabase\.(co|in)/i,/eyJhbGciOi[A-Za-z0-9_-]{10,}/];
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
for (const file of walk(out)) {
  if (file.endsWith(".map")) rmSync(file);
  else if (/\.(js|html|css|json|webmanifest)$/.test(file)) {
    const original = readFileSync(file, "utf8");
    const text = original.replace(authorName, "Liderança (demonstração)");
    if (text !== original) writeFileSync(file, text);
    for (const re of suspicious) {
      if (re.test(text)) {
        console.error(`Conteúdo suspeito (${re}) em ${file}. Build abortado.`);
        process.exit(1);
      }
    }
  }
}

// Relógio da demonstração: fora do expediente (noite, fim de semana, feriado) o painel mostraria um
// galpão parado. Este script roda antes do app e leva o relógio para as 14h20 do último dia útil.
const CLOCK = `(function () {
  var HOLIDAYS = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"];
  var Real = Date, DAY = 864e5, SP = 3 * 36e5; // São Paulo é UTC-3
  function working(ms) {
    var d = new Real(ms - SP), w = d.getUTCDay();
    return w > 0 && w < 6 && HOLIDAYS.indexOf(d.toISOString().slice(5, 10)) < 0;
  }
  var now = Real.now(), hour = new Real(now - SP).getUTCHours();
  if (!(working(now) && hour >= 10 && hour < 17)) {
    var midnight = Math.floor((now - SP) / DAY) * DAY + SP;
    if (hour < 10 || !working(now)) do { midnight -= DAY; } while (!working(midnight));
    var offset = midnight + (14 * 60 + 20) * 6e4 - now;
    function Demo() {
      var a = arguments;
      if (!new.target) return new Real(Real.now() + offset).toString();
      return Reflect.construct(Real, a.length ? a : [Real.now() + offset], new.target);
    }
    Demo.prototype = Real.prototype;
    Object.setPrototypeOf(Demo, Real);
    Demo.now = function () { return Real.now() + offset; };
    Real.prototype.constructor = Demo;
    window.Date = Demo;
  }
  if (window !== window.top) {
    var paused = false;
    var nativeSetInterval = window.setInterval.bind(window);
    var nativeSetTimeout = window.setTimeout.bind(window);
    var nativeClearTimeout = window.clearTimeout.bind(window);
    var nativeRaf = window.requestAnimationFrame.bind(window);
    var nativeCancelRaf = window.cancelAnimationFrame.bind(window);
    var queuedRafs = new Map();
    var queuedTimeouts = new Map();
    var fakeRafId = 1e6;
    window.setInterval = function (fn, ms) {
      if (typeof fn !== "function") return nativeSetInterval.apply(window, arguments);
      var rest = Array.prototype.slice.call(arguments, 2);
      return nativeSetInterval(function () { if (!paused) fn.apply(window, rest); }, ms);
    };
    window.setTimeout = function (fn, ms) {
      if (typeof fn !== "function") return nativeSetTimeout.apply(window, arguments);
      var rest = Array.prototype.slice.call(arguments, 2);
      var id = nativeSetTimeout(function () {
        if (!paused) { fn.apply(window, rest); }
        else { queuedTimeouts.set(id, function () { fn.apply(window, rest); }); }
      }, ms);
      return id;
    };
    window.clearTimeout = function (id) {
      queuedTimeouts.delete(id);
      nativeClearTimeout(id);
    };
    window.requestAnimationFrame = function (cb) {
      if (!paused) return nativeRaf(cb);
      var id = ++fakeRafId;
      queuedRafs.set(id, cb);
      return id;
    };
    window.cancelAnimationFrame = function (id) {
      if (!queuedRafs.delete(id)) nativeCancelRaf(id);
    };
    try {
      Object.defineProperty(document, "hidden", { configurable: true, get: function () { return paused; } });
      Object.defineProperty(document, "visibilityState", { configurable: true, get: function () { return paused ? "hidden" : "visible"; } });
    } catch (e) {}
    window.__hopeSetPaused = function (next) {
      next = !!next;
      if (next === paused) return;
      paused = next;
      try {
        document.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event(paused ? "blur" : "focus"));
      } catch (e) {}
      if (!paused) {
        if (queuedTimeouts.size) {
          var tBatch = Array.from(queuedTimeouts.values());
          queuedTimeouts.clear();
          for (var j = 0; j < tBatch.length; j++) nativeSetTimeout(tBatch[j], 0);
        }
        if (queuedRafs.size) {
          var batch = Array.from(queuedRafs.values());
          queuedRafs.clear();
          for (var i = 0; i < batch.length; i++) nativeRaf(batch[i]);
        }
      }
    };
  }
})();
`;
writeFileSync(join(out, "demo-clock.js"), CLOCK);
const indexPath = join(out, "index.html");
const indexHtml = readFileSync(indexPath, "utf8");
if (!indexHtml.includes("</title>")) throw new Error("index.html da demo sem <title>: não dá para incluir o relógio.");
writeFileSync(indexPath, indexHtml.replace("</title>", `</title>\n    <script src="${BASE}demo-clock.js"></script>`));

rmSync(dest, { recursive: true, force: true });
cpSync(out, dest, { recursive: true });
rmSync(out, { recursive: true, force: true });
console.log(`Demo do Hope SaaS copiado para ${dest}`);
