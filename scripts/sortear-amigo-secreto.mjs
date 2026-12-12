#!/usr/bin/env node
/**
 * Sorteio do amigo secreto.
 *
 * Lê sorteio/participantes.txt, sorteia e grava um link por pessoa em sorteio/links.txt e
 * sorteio/links.html (com botões de copiar e de mandar pelo WhatsApp). A pasta sorteio/ é
 * ignorada pelo git: nem os nomes nem os links vão para o repositório público.
 *
 * O resultado só existe dentro dos links. O script nunca mostra quem tirou quem, e a lista sai
 * na ordem do arquivo de participantes, não na ordem do sorteio.
 *
 *   npm run amigo-secreto                  sorteia (se ainda não houver sorteio)
 *   npm run amigo-secreto -- --refazer     descarta os links anteriores e sorteia de novo
 *
 * Todo mundo entra numa roda só (A tira B, B tira C, ..., o último tira A): na troca de
 * presentes dá para seguir a sequência sem a roda fechar antes de passar por todos.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeDraw, payloadSize } from "../src/amigo-secreto/codec.ts";
import { COMBINADO, EVENTO, PAGINA_URL } from "../src/amigo-secreto/config.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const pasta = join(raiz, "sorteio");
const arquivoNomes = join(pasta, "participantes.txt");
const arquivoTexto = join(pasta, "links.txt");
const arquivoHtml = join(pasta, "links.html");
const refazer = process.argv.includes("--refazer");
const rel = (p) => relative(raiz, p).replaceAll("\\", "/");

const MODELO = `# Participantes do amigo secreto: um nome por linha, do jeito que deve aparecer na página.
#
# Para duas pessoas não tirarem uma à outra (um casal, por exemplo), escreva uma linha assim:
#   Fulana x Ciclano
#
# Linhas começando com # são ignoradas.
`;

function sair(mensagem) {
  console.error(`\n${mensagem}\n`);
  process.exit(1);
}

if (!existsSync(arquivoNomes)) {
  mkdirSync(pasta, { recursive: true });
  writeFileSync(arquivoNomes, MODELO);
  sair(`Criei ${rel(arquivoNomes)}. Coloque um nome por linha e rode de novo.`);
}

if (existsSync(arquivoTexto) && !refazer) {
  sair(
    `Já existe um sorteio em ${rel(arquivoTexto)}.\n` +
      `Para sortear de novo, rode com --refazer. Os links antigos continuam abrindo o resultado antigo,\n` +
      `então mande só os novos para todo mundo.`,
  );
}

const nomes = [];
const evitar = [];
for (const linha of readFileSync(arquivoNomes, "utf8").split(/\r?\n/)) {
  const texto = linha.replace(/#.*/, "").trim();
  if (!texto) continue;
  const par = texto.split(/\s+x\s+/i);
  if (par.length === 2) evitar.push(par.map((n) => n.trim()));
  else nomes.push(texto);
}

const chave = (n) => n.toLocaleLowerCase("pt-BR");
if (nomes.length < 3) sair(`O sorteio precisa de pelo menos 3 pessoas (achei ${nomes.length} em ${rel(arquivoNomes)}).`);
const repetidos = nomes.filter((n, i) => nomes.findIndex((m) => chave(m) === chave(n)) !== i);
if (repetidos.length) sair(`Nome repetido em ${rel(arquivoNomes)}: ${repetidos.join(", ")}.`);
for (const par of evitar) {
  for (const n of par) if (!nomes.some((m) => chave(m) === chave(n))) sair(`"${n}" aparece em "${par.join(" x ")}", mas não está na lista de nomes.`);
}

function sortearInteiro(max) {
  const limite = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limite);
  return buf[0] % max;
}

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = sortearInteiro(i + 1);
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const proibido = new Set(evitar.flatMap(([a, b]) => [`${chave(a)}\n${chave(b)}`, `${chave(b)}\n${chave(a)}`]));
let roda = null;
for (let tentativa = 0; tentativa < 200_000 && !roda; tentativa++) {
  const ordem = embaralhar(nomes);
  const ok = ordem.every((n, i) => !proibido.has(`${chave(n)}\n${chave(ordem[(i + 1) % ordem.length])}`));
  if (ok) roda = ordem;
}
if (!roda) sair("Não deu para sortear com essas restrições. Tire alguma linha \"x\" e tente de novo.");

const tirou = new Map(roda.map((n, i) => [n, roda[(i + 1) % roda.length]]));
// Todo link do mesmo tamanho: o comprimento não entrega o nome de quem foi tirado.
const tamanho = payloadSize(nomes);
const combinado = COMBINADO.map((c) => `${c.emoji} ${c.rotulo} ${c.valor}`).join("\n");
const links = nomes.map((nome) => {
  const token = encodeDraw({ giver: nome, receiver: tirou.get(nome) }, crypto.getRandomValues(new Uint8Array(3)), tamanho);
  const url = `${PAGINA_URL}#${token}`;
  const mensagem = `Oi, ${nome}! 🎄 Chegou o seu papelzinho do ${EVENTO.nome.toLowerCase()}. Abra o link e toque no papel até desamassar:\n${url}\n\n${combinado}\n\nNão mostre pra ninguém, hein? 🤫`;
  return { nome, url, mensagem };
});

const quando = new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const cabecalho = `${EVENTO.nome} · ${EVENTO.edicao}\nSorteio de ${quando}, ${nomes.length} participantes${evitar.length ? `, ${evitar.length} par(es) que não se tiram` : ""}.`;

writeFileSync(
  arquivoTexto,
  [
    cabecalho,
    "Cada link mostra o resultado de uma pessoa só. Mande cada um só para o dono, e não abra o dos outros.",
    "",
    ...links.map((l) => `━━━━━━━━━━ ${l.nome}\n\n${l.mensagem}\n`),
  ].join("\n"),
);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
writeFileSync(
  arquivoHtml,
  `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Links do ${esc(EVENTO.nome.toLowerCase())}</title>
<style>
body{margin:0;font:16px/1.45 system-ui,sans-serif;background:#1f5c45;color:#fff4da}
main{max-width:40rem;margin:0 auto;padding:2rem 1rem 3rem}
h1{margin:0 0 .25rem;font-size:1.6rem}p{margin:.25rem 0 1.25rem;opacity:.85}
ol{list-style:none;padding:0;margin:0;display:grid;gap:.6rem}
li{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;background:#fff4da;color:#1b1712;border:2px solid #1b1712;border-radius:14px;padding:.7rem .8rem}
li strong{flex:1 1 8rem;font-size:1.1rem}
button,a{font:inherit;font-weight:600;border:2px solid #1b1712;border-radius:10px;padding:.35rem .8rem;cursor:pointer;text-decoration:none;color:#1b1712;background:#fff}
a{background:#25d366}li.feito{opacity:.55}li.feito strong::after{content:" ✓ enviado"}
</style></head><body><main>
<h1>${esc(EVENTO.nome)} · ${esc(EVENTO.edicao)}</h1>
<p>${esc(`Sorteio de ${quando}.`)} Mande cada link só para o dono. Não abra o dos outros. 😉</p>
<ol>
${links
  .map(
    (l) =>
      `<li><strong>${esc(l.nome)}</strong><button type="button" data-msg="${esc(l.mensagem)}">Copiar mensagem</button><a href="https://wa.me/?text=${encodeURIComponent(l.mensagem)}" target="_blank" rel="noopener">WhatsApp</a></li>`,
  )
  .join("\n")}
</ol></main>
<script>
document.querySelectorAll("li").forEach((li) => {
  const marcar = () => li.classList.add("feito");
  li.querySelector("a").addEventListener("click", marcar);
  const botao = li.querySelector("button");
  botao.addEventListener("click", async () => {
    await navigator.clipboard.writeText(botao.dataset.msg);
    botao.textContent = "Copiado!";
    marcar();
    setTimeout(() => (botao.textContent = "Copiar mensagem"), 1600);
  });
});
</script></body></html>
`,
);

console.log(`\n${cabecalho}\n`);
for (const l of links) console.log(`${l.nome.padEnd(14)} ${l.url}`);
console.log(`\nMensagens prontas em ${rel(arquivoTexto)}; com botões de copiar e de WhatsApp em ${rel(arquivoHtml)}.\n`);
