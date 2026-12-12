#!/usr/bin/env node
/**
 * Sorteio do amigo secreto.
 *
 * Lê sorteio/participantes.txt, sorteia e grava um link por pessoa em sorteio/links.txt e
 * sorteio/links.html (com botões de copiar e de mandar pelo WhatsApp). Cada sorteio fica anotado
 * em sorteio/registro.json. A pasta sorteio/ é ignorada pelo git: nem os nomes nem os links vão
 * para o repositório público.
 *
 * O resultado só existe dentro dos links, embaralhado. O script nunca mostra quem tirou quem: a
 * lista sai na ordem do arquivo de participantes, e a conferência só diz se cada regra vale.
 *
 *   npm run amigo-secreto                  sorteia (se ainda não houver sorteio) e confere
 *   npm run amigo-secreto -- --refazer     descarta os links anteriores e sorteia de novo
 *   npm run amigo-secreto:conferir         confere os links sem mostrar quem tirou quem
 *   npm run amigo-secreto:mensagens        refaz só o texto das mensagens (valor, data...) com os
 *                                          mesmos links: o sorteio não muda
 *
 * Todo mundo entra numa roda só (A tira B, B tira C, ..., o último tira A): na troca de
 * presentes dá para seguir a sequência sem a roda fechar antes de passar por todos.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeDraw, encodeDraw, payloadSize } from "../src/amigo-secreto/codec.ts";
import { COMBINADO, EVENTO, PAGINA_URL } from "../src/amigo-secreto/config.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const pasta = join(raiz, "sorteio");
const arquivoNomes = join(pasta, "participantes.txt");
const arquivoTexto = join(pasta, "links.txt");
const arquivoHtml = join(pasta, "links.html");
const arquivoRegistro = join(pasta, "registro.json");
const rel = (p) => relative(raiz, p).replaceAll("\\", "/");

const MODELO = `# Participantes do amigo secreto: um nome por linha, do jeito que deve aparecer na página.
#
# Para duas pessoas não tirarem uma à outra (um casal, por exemplo), escreva uma linha assim:
#   Fulana x Ciclano
#
# Linhas começando com # são ignoradas.
`;

const AVISO_REGISTRO =
  "Registro dos sorteios do amigo secreto. Quem tirou quem só existe embaralhado dentro dos links. " +
  "Para conferir sem ver o resultado: npm run amigo-secreto:conferir. Não abra os links dos outros.";

const COMBINADO_LINHAS = COMBINADO.map((c) => `${c.emoji} ${c.rotulo} ${c.valor}`);

function sair(mensagem) {
  console.error(`\n${mensagem}\n`);
  process.exit(1);
}

const chave = (n) => n.toLocaleLowerCase("pt-BR");

function mensagemPara(nome, url) {
  return (
    `Oi, ${nome}! 🎄 Chegou o seu papelzinho do ${EVENTO.nome.toLowerCase()}. Abra o link e toque no papel até desamassar:\n${url}\n\n` +
    `${COMBINADO_LINHAS.join("\n")}\n\nNão mostre pra ninguém, hein? 🤫`
  );
}

/** sorteio/participantes.txt: os nomes, na ordem do arquivo, e os pares que não podem se tirar. */
function lerLista() {
  const nomes = [];
  const evitar = [];
  for (const linha of readFileSync(arquivoNomes, "utf8").split(/\r?\n/)) {
    const texto = linha.replace(/#.*/, "").trim();
    if (!texto) continue;
    const par = texto.split(/\s+x\s+/i);
    if (par.length === 2) evitar.push(par.map((n) => n.trim()));
    else nomes.push(texto);
  }
  if (nomes.length < 3) sair(`O sorteio precisa de pelo menos 3 pessoas (achei ${nomes.length} em ${rel(arquivoNomes)}).`);
  const repetidos = nomes.filter((n, i) => nomes.findIndex((m) => chave(m) === chave(n)) !== i);
  if (repetidos.length) sair(`Nome repetido em ${rel(arquivoNomes)}: ${repetidos.join(", ")}.`);
  for (const par of evitar) {
    for (const n of par) if (!nomes.some((m) => chave(m) === chave(n))) sair(`"${n}" aparece em "${par.join(" x ")}", mas não está na lista de nomes.`);
  }
  return { nomes, evitar };
}

/** Código curto tirado dos próprios links: identifica um sorteio sem dizer nada sobre o resultado. */
function codigoDoSorteio(urls) {
  const h = createHash("sha256").update([...urls].sort().join("\n")).digest("hex").slice(0, 8).toUpperCase();
  return `${h.slice(0, 4)}-${h.slice(4)}`;
}

const URL_NA_MENSAGEM = /https?:\/\/\S+/;

function cabecalhoDe(quando, nomes, evitar) {
  return `${EVENTO.nome} · ${EVENTO.edicao}\nSorteio de ${quando}, ${nomes.length} participantes${evitar.length ? `, ${evitar.length} par(es) que não se tiram` : ""}.`;
}

/** As mensagens de links.txt, uma por pessoa, cada uma depois de uma linha "━━━ Nome". */
function lerMensagens() {
  const texto = readFileSync(arquivoTexto, "utf8");
  const quando = texto.match(/Sorteio de (.+?), \d+ participantes/)?.[1] ?? "data desconhecida";
  const blocos = [];
  for (const linha of texto.split(/\r?\n/)) {
    const cabeca = linha.match(/^━+ (.+)$/);
    if (cabeca) blocos.push({ nome: cabeca[1].trim(), linhas: [] });
    else blocos.at(-1)?.linhas.push(linha);
  }
  const mensagens = new Map();
  const repetidos = [];
  for (const b of blocos) {
    if (mensagens.has(b.nome)) repetidos.push(b.nome);
    else mensagens.set(b.nome, b.linhas.join("\n").trim());
  }
  return { quando, mensagens, repetidos };
}

/** Grava sorteio/links.txt e sorteio/links.html com as mensagens prontas para mandar. */
function escreverArquivos(links, cabecalho, quando) {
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
}

function lerRegistro() {
  if (!existsSync(arquivoRegistro)) return { aviso: AVISO_REGISTRO, sorteios: [] };
  return JSON.parse(readFileSync(arquivoRegistro, "utf8"));
}

function registrar(sorteio) {
  const registro = lerRegistro();
  registro.sorteios.push(sorteio);
  writeFileSync(arquivoRegistro, `${JSON.stringify(registro, null, 2)}\n`);
}

/* ---------- sorteio ---------- */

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

function sortear() {
  if (!existsSync(arquivoNomes)) {
    mkdirSync(pasta, { recursive: true });
    writeFileSync(arquivoNomes, MODELO);
    sair(`Criei ${rel(arquivoNomes)}. Coloque um nome por linha e rode de novo.`);
  }
  if (existsSync(arquivoTexto) && !process.argv.includes("--refazer")) {
    sair(
      `Já existe um sorteio em ${rel(arquivoTexto)}.\n` +
        `Para sortear de novo, rode com --refazer. Os links antigos continuam abrindo o resultado antigo,\n` +
        `então mande só os novos para todo mundo.`,
    );
  }

  const { nomes, evitar } = lerLista();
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
  const links = nomes.map((nome) => {
    const token = encodeDraw({ giver: nome, receiver: tirou.get(nome) }, crypto.getRandomValues(new Uint8Array(3)), tamanho);
    const url = `${PAGINA_URL}#${token}`;
    return { nome, url, mensagem: mensagemPara(nome, url) };
  });

  const quando = new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  const cabecalho = cabecalhoDe(quando, nomes, evitar);
  escreverArquivos(links, cabecalho, quando);

  registrar({
    codigo: codigoDoSorteio(links.map((l) => l.url)),
    quando,
    participantes: nomes,
    naoSeTiram: evitar,
    links: Object.fromEntries(links.map((l) => [l.nome, l.url])),
  });

  console.log(`\n${cabecalho}\n`);
  for (const l of links) console.log(`${l.nome.padEnd(14)} ${l.url}`);
  console.log(`\nMensagens prontas em ${rel(arquivoTexto)}; com botões de copiar e de WhatsApp em ${rel(arquivoHtml)}.`);
  conferir();
}

/* ---------- conferência ---------- */

/**
 * Abre todos os links aqui dentro e confere as regras do sorteio. Quem tirou quem nunca sai daqui:
 * a saída só diz se cada regra vale e, quando algo falha, conta quantos casos (sem dizer quais).
 */
function conferir() {
  if (!existsSync(arquivoNomes)) sair(`Não achei ${rel(arquivoNomes)}.`);
  if (!existsSync(arquivoTexto)) sair(`Ainda não há sorteio: ${rel(arquivoTexto)} não existe.`);
  const { nomes, evitar } = lerLista();
  let problemas = 0;
  const regra = (certo, seCerto, seErrado) => {
    console.log(`  ${certo ? "✓" : "✗"} ${certo ? seCerto : seErrado}`);
    if (!certo) problemas++;
  };
  const nota = (texto) => console.log(`  · ${texto}`);
  const lista = (ns) => ns.join(", ");

  console.log(`\nConferência do ${EVENTO.nome.toLowerCase()} · ${EVENTO.edicao} (nada aqui mostra quem tirou quem)\n`);

  const { quando, mensagens, repetidos } = lerMensagens();
  const semLink = nomes.filter((n) => !mensagens.has(n));
  const foraDaLista = [...mensagens.keys()].filter((n) => !nomes.includes(n));
  regra(
    !repetidos.length && !semLink.length && !foraDaLista.length,
    `${nomes.length} participantes na lista e um link para cada um`,
    [
      semLink.length ? `sem link: ${lista(semLink)}` : "",
      foraDaLista.length ? `link para quem não está na lista: ${lista(foraDaLista)}` : "",
      repetidos.length ? `mais de um link para: ${lista(repetidos)}` : "",
    ]
      .filter(Boolean)
      .join("; "),
  );

  // Abre cada link. `pares` (quem tira → quem foi tirado) fica só aqui dentro e nunca é impresso.
  const urls = new Map();
  const pares = new Map();
  const naoAbrem = [];
  const outroEndereco = [];
  const naoBatem = [];
  for (const [nome, mensagem] of mensagens) {
    const url = mensagem.match(URL_NA_MENSAGEM)?.[0] ?? "";
    urls.set(nome, url);
    const corte = url.indexOf("#");
    if (corte < 0 || url.slice(0, corte) !== PAGINA_URL) outroEndereco.push(nome);
    const draw = corte < 0 ? null : decodeDraw(url.slice(corte + 1));
    if (!draw) naoAbrem.push(nome);
    else if (draw.giver !== nome || !mensagem.startsWith(`Oi, ${nome}!`)) naoBatem.push(nome);
    else pares.set(nome, draw.receiver);
  }
  regra(!naoAbrem.length, "Todos os links abrem (nenhum cortado ou alterado)", `link que não abre (cortado ou alterado): ${lista(naoAbrem)}`);
  regra(!outroEndereco.length, `Todos apontam para a página publicada (${PAGINA_URL})`, `link que não aponta para ${PAGINA_URL}: ${lista(outroEndereco)}`);
  regra(!naoBatem.length, "Cada link está na mensagem certa: o de cada pessoa abre com o nome dela", `mensagem com o link ou a saudação de outra pessoa: ${lista(naoBatem)}`);

  if (pares.size !== nomes.length || naoBatem.length) {
    regra(false, "", "as regras do sorteio só podem ser conferidas quando todos os links estiverem certos");
  } else {
    const vezes = new Map();
    for (const tirado of pares.values()) vezes.set(tirado, (vezes.get(tirado) ?? 0) + 1);
    const duasVezes = [...vezes.values()].filter((v) => v > 1).length;
    const ninguemTirou = nomes.filter((n) => !vezes.has(n)).length;
    const deFora = [...pares.values()].filter((t) => !nomes.includes(t)).length;
    regra(
      !duasVezes && !ninguemTirou && !deFora,
      "Cada pessoa tirou alguém da lista, e cada uma foi tirada uma vez só",
      [
        duasVezes ? `${duasVezes} pessoa(s) tirada(s) mais de uma vez` : "",
        ninguemTirou ? `${ninguemTirou} pessoa(s) que ninguém tirou` : "",
        deFora ? `${deFora} link(s) com um nome que não está na lista` : "",
      ]
        .filter(Boolean)
        .join("; "),
    );
    const proprios = [...pares].filter(([quem, tirado]) => quem === tirado).length;
    regra(!proprios, "Ninguém tirou o próprio nome", `${proprios} pessoa(s) tiraram o próprio nome`);
    const duplas = [...pares].filter(([quem, tirado]) => quem !== tirado && pares.get(tirado) === quem).length / 2;
    regra(!duplas, "Nenhuma dupla tirou uma à outra", `${duplas} dupla(s) tiraram uma à outra`);
    const naRoda = new Set();
    for (let atual = nomes[0]; atual !== undefined && !naRoda.has(atual); atual = pares.get(atual)) naRoda.add(atual);
    regra(
      naRoda.size === nomes.length,
      "Todo mundo numa roda só: na revelação, a sequência passa por todos antes de fechar",
      "a roda fecha antes de passar por todo mundo",
    );
    if (!evitar.length) nota("Nenhum par proibido na lista (linha “Fulana x Ciclano”)");
    else {
      const porChave = new Map([...pares].map(([quem, tirado]) => [chave(quem), chave(tirado)]));
      const quebrados = evitar.filter(([a, b]) => porChave.get(chave(a)) === chave(b) || porChave.get(chave(b)) === chave(a)).length;
      regra(!quebrados, `Os ${evitar.length} par(es) proibido(s) não se tiraram`, `${quebrados} par(es) proibido(s) se tiraram`);
    }
  }

  const tamanhos = new Set([...urls.values()].map((u) => u.length));
  regra(tamanhos.size <= 1, "Todos os links têm o mesmo tamanho (o tamanho não dá pista)", "os links têm tamanhos diferentes, e o tamanho pode dar pista de quem foi tirado");

  const semCombinado = [...mensagens].filter(([, m]) => !COMBINADO_LINHAS.every((l) => m.includes(l))).map(([n]) => n);
  regra(
    !semCombinado.length,
    `Todas as mensagens trazem o combinado: ${COMBINADO.map((c) => `${c.rotulo} ${c.valor}`).join(" · ")}`,
    `mensagem sem o combinado atual (${COMBINADO.map((c) => `${c.rotulo} ${c.valor}`).join(" · ")}): ${lista(semCombinado)}. Atualize com "npm run amigo-secreto:mensagens"`,
  );

  if (!existsSync(arquivoHtml)) regra(false, "", `${rel(arquivoHtml)} não existe`);
  else {
    const desfazer = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    const doUri = (s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return null;
      }
    };
    const itens = new Map();
    const html = readFileSync(arquivoHtml, "utf8");
    for (const m of html.matchAll(/<li><strong>([^<]*)<\/strong><button type="button" data-msg="([^"]*)">[^<]*<\/button><a href="https:\/\/wa\.me\/\?text=([^"]*)"/g)) {
      itens.set(desfazer(m[1]), [desfazer(m[2]), doUri(m[3])]);
    }
    const diferentes = nomes.filter((n) => !itens.has(n) || itens.get(n).some((msg) => msg !== mensagens.get(n)));
    const sobrando = [...itens.keys()].filter((n) => !nomes.includes(n));
    regra(
      !diferentes.length && !sobrando.length,
      `${rel(arquivoHtml)} tem as mesmas mensagens, cada uma no nome certo (copiar e WhatsApp)`,
      `${rel(arquivoHtml)} não bate com ${rel(arquivoTexto)}: ${lista([...diferentes, ...sobrando])}`,
    );
  }

  const codigo = codigoDoSorteio(nomes.map((n) => urls.get(n) ?? ""));
  const registro = lerRegistro();
  const ultimo = registro.sorteios.at(-1);
  if (!ultimo) {
    registrar({ codigo, quando, participantes: nomes, naoSeTiram: evitar, links: Object.fromEntries(nomes.map((n) => [n, urls.get(n) ?? null])) });
    nota(`Este sorteio ainda não estava no registro: anotei em ${rel(arquivoRegistro)} com o código ${codigo}`);
  } else {
    const iguais = ultimo.codigo === codigo && nomes.every((n) => ultimo.links?.[n] === urls.get(n));
    regra(iguais, `São os links do sorteio registrado ${codigo} (${ultimo.quando})`, `os links não são os do último sorteio registrado (${ultimo.codigo}, ${ultimo.quando})`);
    if (registro.sorteios.length > 1) {
      nota(`Há ${registro.sorteios.length} sorteios no registro e vale o último. Se algum link de um sorteio anterior já foi enviado, mande os novos para todo mundo.`);
    }
  }

  if (problemas) {
    console.log(`\n${problemas} problema(s). Se for no sorteio, refaça com "npm run amigo-secreto -- --refazer" e mande os links novos para todo mundo.\n`);
    process.exitCode = 1;
  } else {
    console.log(`\nTudo certo com o sorteio ${codigo}.\n`);
  }
}

/* ---------- só as mensagens ---------- */

/**
 * Reescreve links.txt e links.html com o texto atual das mensagens (combinado, saudação) e os
 * MESMOS links: o sorteio não muda, e quem já recebeu o link continua com o resultado certo.
 */
function refazerMensagens() {
  if (!existsSync(arquivoNomes)) sair(`Não achei ${rel(arquivoNomes)}.`);
  if (!existsSync(arquivoTexto)) sair(`Ainda não há sorteio: ${rel(arquivoTexto)} não existe.`);
  const { nomes, evitar } = lerLista();
  const { quando, mensagens, repetidos } = lerMensagens();
  const semLink = nomes.filter((n) => !URL_NA_MENSAGEM.test(mensagens.get(n) ?? ""));
  const foraDaLista = [...mensagens.keys()].filter((n) => !nomes.includes(n));
  if (semLink.length || foraDaLista.length || repetidos.length) {
    sair(
      `A lista e ${rel(arquivoTexto)} não batem, então não mexi em nada.` +
        (semLink.length ? `
Sem link: ${semLink.join(", ")}.` : "") +
        (foraDaLista.length ? `
Link para quem não está na lista: ${foraDaLista.join(", ")}.` : "") +
        (repetidos.length ? `
Mais de um link para: ${repetidos.join(", ")}.` : ""),
    );
  }
  const links = nomes.map((nome) => {
    const url = mensagens.get(nome).match(URL_NA_MENSAGEM)[0];
    return { nome, url, mensagem: mensagemPara(nome, url) };
  });
  escreverArquivos(links, cabecalhoDe(quando, nomes, evitar), quando);
  console.log(`
Mensagens reescritas em ${rel(arquivoTexto)} e ${rel(arquivoHtml)}, com os mesmos links: o sorteio não mudou.`);
  conferir();
}

if (process.argv.includes("--conferir")) conferir();
else if (process.argv.includes("--mensagens")) refazerMensagens();
else sortear();
