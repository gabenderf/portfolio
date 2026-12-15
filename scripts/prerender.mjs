/**
 * Pré-renderiza o HTML inicial do portfólio em dist/index.html logo após o `vite build`,
 * e prioriza o CSS antes dos scripts no <head> para FCP/LCP imediatos.
 */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const root = resolve(import.meta.dirname, "..");
const htmlPath = join(root, "dist", "index.html");
let html = readFileSync(htmlPath, "utf8");

if (!html.includes('<div id="root"></div>')) {
  console.log("[prerender] #root já preenchido; pulando.");
  process.exit(0);
}

// Move o stylesheet principal antes do <script type="module"> e dos modulepreload
// para o navegador pintar o HTML pré-renderizado sem disputar banda com o bundle JS.
const cssMatch = html.match(/<link rel="stylesheet" crossorigin href="\/assets\/main-[^"]+\.css">/);
const scriptMatch = html.match(/<script type="module" crossorigin src="\/assets\/main-[^"]+\.js"><\/script>/);
if (cssMatch && scriptMatch && html.indexOf(cssMatch[0]) > html.indexOf(scriptMatch[0])) {
  html = html.replace(cssMatch[0], "").replace(scriptMatch[0], `${cssMatch[0]}\n  ${scriptMatch[0]}`);
}

const ssrDir = join(root, "node_modules", ".vite-prerender");
try {
  await build({
    configFile: false,
    root,
    base: "/",
    plugins: [react()],
    logLevel: "error",
    build: {
      ssr: "src/prerender.tsx",
      outDir: ssrDir,
      emptyOutDir: true,
      ssrEmitAssets: false,
    },
  });
  const mod = await import(pathToFileURL(join(ssrDir, "prerender.js")).href);
  const rendered = mod.render();
  if (rendered.includes("<!--$!-->")) {
    throw new Error("Suspense boundary suspendeu durante SSR — verifique componentes lazy no render inicial.");
  }
  writeFileSync(htmlPath, html.replace('<div id="root"></div>', `<div id="root">${rendered}</div>`));
  console.log(`[prerender] dist/index.html pré-renderizado (${(rendered.length / 1024).toFixed(1)} KB HTML).`);
} finally {
  rmSync(ssrDir, { recursive: true, force: true });
}
