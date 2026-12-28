/**
 * Texto das seções. Os módulos do SaaS Hope ficam em modules.ts; aqui está todo o resto.
 */
import antigravityLogo from "../assets/tools/antigravity.svg";
import claudeCodeLogo from "../assets/tools/claude-code.svg";
import codexLogo from "../assets/tools/codex.svg";
import grokBotLogo from "../assets/tools/grok-bot.png";
import t3CodeLogo from "../assets/tools/t3-code.svg";
import type { BrandName } from "../ui/Brand";

export const LINKS = {
  linkedin: "https://www.linkedin.com/in/gabrielandersonf/",
  github: "https://github.com/gabenderf",
  x: "https://x.com/gbrandfl",
  cv: "/curriculo-gabriel-anderson-filho.pdf",
  saasRepo: "https://github.com/gabenderf/hope-saas-demo",
};

export const nav = [
  { label: "SaaS Hope", href: "#saas-hope" },
  { label: "Integrações", href: "#integracoes" },
  { label: "Como trabalho", href: "#como-trabalho" },
  { label: "Sobre", href: "#sobre" },
  { label: "Contato", href: "#contato" },
];

export const hero = {
  line1: "Entendo o processo.",
  line2: "Depois, construo a solução.",
  lead:
    "Prazer, meu nome é Gabriel. Coordeno a operação digital de uma distribuidora e construo, com IA, os sistemas que ela usa todo dia. " +
    "O maior deles é o SaaS Hope, e você pode usá-lo aqui mesmo.",
  caption: "Cada ponto é um pedido. São 1.348, o volume de uma terça-feira na Hope.",
  captionNote: "A divisão por hora é ilustrativa.",
};

export const saas = {
  title: "SaaS Hope",
  lead:
    "Uma plataforma que reúne expedição, pedidos, produção, etiquetas e financeiro de um e-commerce que envia de 700 a 1.500 pedidos por dia. " +
    "Não é print nem vídeo: é o próprio sistema, com dados fictícios, rodando no seu navegador.",
  modulesTitle: "O que cada módulo resolve",
  modulesLead: "Todos nasceram de um problema que eu via acontecer na operação.",
};

/* ------------------------------------------------------------------ integrações */

export const integrations = {
  title: "De onde vem cada número",
  lead:
    "Nenhum módulo depende de alguém redigitar dado de outro sistema. Escolha um e siga o caminho da informação até a tela.",
};

export type NodeId =
  | "shopee" | "erp" | "omie" | "nota" | "folha"
  | "gateway" | "extensao" | "leitor" | "danfe" | "lancamento"
  | "banco" | "motor"
  | "expedicao" | "b2b" | "producao" | "etiquetas" | "conciliacao";

export const NODES: Record<NodeId, { col: 0 | 1 | 2 | 3; row: number; title: string; sub: string }> = {
  shopee: { col: 0, row: 0, title: "Shopee", sub: "API oficial, duas lojas" },
  erp: { col: 0, row: 1, title: "Bancadas", sub: "checkout do UpSeller" },
  omie: { col: 0, row: 2, title: "Omie", sub: "ERP dos pedidos B2B" },
  folha: { col: 0, row: 3, title: "Folha da máquina", sub: "anotada pelo operador" },
  nota: { col: 0, row: 4, title: "Nota fiscal", sub: "PDF da DANFE" },
  gateway: { col: 1, row: 0, title: "Gateway Shopee", sub: "fila a cada 5 min" },
  extensao: { col: 1, row: 1, title: "Extensão", sub: "registra cada bipe" },
  leitor: { col: 1, row: 2, title: "Leitura do Omie", sub: "a cada 15 min" },
  lancamento: { col: 1, row: 3, title: "Lançamento", sub: "só pelo teclado" },
  danfe: { col: 1, row: 4, title: "Leitor de PDF", sub: "roda no navegador" },
  banco: { col: 2, row: 2.55, title: "Supabase", sub: "regras e auditoria" },
  motor: { col: 2, row: 0.6, title: "Motor de previsão", sub: "passos de 5 min" },
  expedicao: { col: 3, row: 0, title: "Expedição", sub: "e Modo TV" },
  conciliacao: { col: 3, row: 1, title: "Conciliação", sub: "carteira e taxas" },
  b2b: { col: 3, row: 2, title: "Pedidos B2B", sub: "quadro e fila" },
  producao: { col: 3, row: 3, title: "Produção", sub: "painel e performance" },
  etiquetas: { col: 3, row: 4, title: "Etiquetas", sub: "uma por volume" },
};

export const EDGES: [NodeId, NodeId][] = [
  ["shopee", "gateway"],
  ["erp", "extensao"],
  ["omie", "leitor"],
  ["folha", "lancamento"],
  ["nota", "danfe"],
  ["gateway", "banco"],
  ["extensao", "banco"],
  ["leitor", "banco"],
  ["lancamento", "banco"],
  ["banco", "motor"],
  ["motor", "expedicao"],
  ["banco", "conciliacao"],
  ["banco", "b2b"],
  ["banco", "producao"],
  ["danfe", "etiquetas"],
];

export type RouteId = "expedicao" | "b2b" | "producao" | "etiquetas" | "conciliacao";

/** Caminho de cada módulo: os nós que acendem e a frase que resume. */
export const ROUTES: { id: RouteId; label: string; path: NodeId[]; text: string }[] = [
  {
    id: "expedicao",
    label: "Expedição",
    path: ["shopee", "erp", "gateway", "extensao", "banco", "motor", "expedicao"],
    text: "A Shopee diz o que precisa sair, a bancada diz o que já saiu. O motor cruza os dois e calcula a hora do fim.",
  },
  {
    id: "b2b",
    label: "Pedidos B2B",
    path: ["omie", "folha", "leitor", "lancamento", "banco", "b2b"],
    text: "O pedido vem do Omie e a capacidade vem da Produção. Juntos, dizem se o prazo cabe na máquina.",
  },
  {
    id: "producao",
    label: "Produção",
    path: ["folha", "lancamento", "banco", "producao"],
    text: "A folha do operador é lançada uma vez e vira painel, faixa de performance e capacidade para o B2B.",
  },
  {
    id: "etiquetas",
    label: "Etiquetas",
    path: ["nota", "danfe", "etiquetas"],
    text: "O PDF é lido no próprio navegador, sem ser enviado a um servidor, e vira uma etiqueta por volume.",
  },
  {
    id: "conciliacao",
    label: "Conciliação",
    path: ["shopee", "gateway", "banco", "conciliacao"],
    text: "Carteira, renda, taxas e devoluções chegam da API oficial a cada 30 minutos.",
  },
];

export type SimId = "painel" | "popup" | "fluxo" | "antes" | "simulador" | "falhas";

export interface Service {
  id: string;
  name: string;
  proof: string;
  proofText: string;
  text: string;
  sims: { id: SimId; label: string; note: string }[];
  decisions: { title: string; text: string }[];
  repo?: string;
}

export const SERVICES: Service[] = [
  {
    id: "gateway",
    name: "Gateway Shopee",
    proof: "98,2%",
    proofText: "dos pedidos bipados passaram a estar na fila da previsão. Com o raspador antigo eram 72,8%, nos mesmos 5 dias.",
    text:
      "Um serviço próprio, com IP fixo em São Paulo, que conversa com a API oficial da Shopee. Ele renova os acessos, lê fila, carteira, taxas e devoluções das duas lojas e grava no banco. Antes, alguém apertava um botão uma vez por manhã.",
    sims: [
      { id: "antes", label: "Antes e agora", note: "Ilustração. Troque a fonte da fila." },
      { id: "fluxo", label: "Como funciona", note: "Ilustração. Cada passo são 5 minutos." },
    ],
    decisions: [
      {
        title: "Uma porta só",
        text: "Só o gateway guarda a chave e o acesso de cada loja, cifrados. O painel nunca vê um token: ele pede, e o gateway confere a permissão antes de agir.",
      },
      {
        title: "Grava por funções, não por tabelas",
        text: "O usuário dele no banco não enxerga as tabelas. Um dado que chega de novo atualiza a linha, nunca duplica.",
      },
      {
        title: "À sombra antes da troca",
        text: "A fila nova rodou um dia ao lado da antiga, sem valer, até as duas serem comparadas.",
      },
    ],
  },
  {
    id: "extensao",
    name: "Extensão das bancadas",
    proof: "+43%",
    proofText: "de produtividade da equipe depois da implantação.",
    text:
      "Uma extensão de Chrome em cada bancada da expedição. Registra cada etiqueta bipada e mostra ao operador o próprio ritmo contra a meta, coisa que o ERP nunca mostrou. É a fonte de tudo o que o painel sabe sobre separação.",
    sims: [
      { id: "painel", label: "Painel do operador", note: "HTML e CSS reais. Clique em “Bipar etiqueta”." },
      { id: "popup", label: "Pareamento", note: "HTML e CSS reais. Clique em “Parear bancada”." },
    ],
    decisions: [
      {
        title: "Bipar duas vezes não duplica",
        text: "A chave é o código de rastreio. O banco só aceita leitura e inclusão nessa tabela, nunca alteração.",
      },
      {
        title: "Troca sem parar o galpão",
        text: "Testes de ponta a ponta com navegador automatizado e instalação máquina a máquina, fora do turno.",
      },
    ],
    repo: "https://github.com/gabenderf/upseller-extension-demo",
  },
  {
    id: "motor",
    name: "Motor de previsão",
    proof: "15.000",
    proofText: "pedidos reais usados para calibrar a simulação.",
    text:
      "Responde à pergunta que a liderança faz todo dia: a que horas o trabalho obrigatório acaba? Simula a fila de 5 em 5 minutos, com os pedidos que ainda vão chegar. O mesmo código roda no gateway e no painel.",
    sims: [
      { id: "simulador", label: "Simulador", note: "Simulação. Arraste o ritmo e veja o término mudar." },
      { id: "falhas", label: "Plausível e errado", note: "Erros reais que pareciam certos. Escolha um caso." },
    ],
    decisions: [
      {
        title: "Dividir não basta",
        text: "Volume dividido por capacidade erra justamente na terça-feira, quando a fila ainda cresce enquanto é consumida.",
      },
      {
        title: "1.000 linhas exatas é suspeito",
        text: "O banco corta respostas em 1.000 linhas sem avisar. Uma fila de 1.160 chegou cortada, e o motor inventou 160 pedidos futuros. Hoje toda lista é lida em páginas.",
      },
    ],
    repo: "https://github.com/gabenderf/previsao-expedicao-demo",
  },
];

/* ------------------------------------------------------------------ como trabalho */

export const process = {
  title: "A IA escreve o código. O sistema é responsabilidade minha.",
  lead:
    "Antes de qualquer linha, meu trabalho é entender onde o processo trava e o que a equipe precisa de verdade. Depois vêm estas cinco etapas, sempre nesta ordem.",
  steps: [
    {
      title: "Contexto",
      text: "Escrevo o problema, o que o sistema deve entregar e por quê. Cada projeto tem um documento com as decisões já tomadas, para nenhum agente rediscutir o que está resolvido.",
    },
    {
      title: "Frentes em paralelo",
      text: "Cada agente trabalha numa parte, numa cópia isolada do projeto. Quem precisa de uma dependência nova pede, não adiciona.",
    },
    {
      title: "Revisão de fora",
      text: "Quem revisa não é quem escreveu. Uma revisão independente do SaaS Hope encontrou 25 pontos, e todos foram tratados.",
    },
    {
      title: "Prova",
      text: "São 1.352 testes automatizados só no painel, mais 267 conferências de permissão contra um banco de teste. “Parece certo” não conta.",
    },
    {
      title: "Entrega sem susto",
      text: "Mudança no banco entra fora do turno, com ensaio antes e caminho de volta escrito, para a expedição não parar.",
    },
  ],
};

export const orchestration = {
  title: "Orquestração",
  text:
    "Para coordenar modelos de fornecedores diferentes, uso o T3 Code, um painel de código aberto que controla vários agentes de programação num lugar só. " +
    "Utilizo modelos SOTA específicos para cada projeto, orquestrando para modelos mais rápidos, com melhor custo-benefício.",
  linkLabel: "T3 Code no GitHub",
  href: "https://github.com/pingdotgg/t3code",
};

export const tools: { name: string; detail: string; logo: string; wide?: boolean }[] = [
  { name: "Claude Code", detail: "Opus 5.6", logo: claudeCodeLogo },
  { name: "Codex", detail: "Astra 6.3", logo: codexLogo },
  { name: "Antigravity", detail: "Neon e Carbon", logo: antigravityLogo },
  { name: "T3 Code", detail: "Orquestração", logo: t3CodeLogo, wide: true },
  { name: "Grok Bot", detail: "Pesquisa e apoio", logo: grokBotLogo },
];

export const stack: { label: string; items: string }[] = [
  { label: "Telas", items: "React 19, TypeScript, Vite, Tailwind, TanStack Query" },
  { label: "Dados", items: "Supabase, PostgreSQL com RLS, Edge Functions, tarefas agendadas" },
  { label: "Integrações", items: "Shopee Open Platform, API do Omie, extensão de Chrome, leitura de PDF" },
  { label: "No ar", items: "Cloudflare Workers, Fly.io, Vercel" },
  { label: "Prova", items: "Vitest, Puppeteer, conferência de permissões por perfil" },
];

/* ------------------------------------------------------------------ princípios, sobre, contato */

export const principles = {
  title: "Regras que a operação me ensinou",
  items: [
    {
      title: "Uma definição por conceito",
      text: "Dois números com o mesmo nome destroem a confiança nos dois. A fórmula do ritmo vive num arquivo só.",
    },
    {
      title: "Como eu saberia se este número estivesse errado?",
      text: "Um dado novo só vale depois de comparado com outra fonte: a fila contra os bipes, a renda contra o extrato.",
    },
    {
      title: "Falhar à vista",
      text: "Leitura incompleta não é gravada como se fosse completa. Se a fila fica 15 minutos sem atualizar, o painel avisa em vermelho.",
    },
    {
      title: "O painel também decide o que é justo",
      text: "Ninguém aparece em vermelho por um dia de fila curta, e máquina quebrada não derruba a média de quem trabalha nela.",
    },
  ],
};

export const about = {
  title: "Da operação para o código",
  paragraphs: [
    "Tenho mais de 4 anos de experiência em operações de e-commerce e hoje coordeno a operação digital de uma distribuidora. Comecei no design gráfico, passei pelo marketing digital e encontrei nas operações aquilo de que mais gosto: entender por que um processo falha e construir a solução.",
    "Nos últimos tempos, a IA virou minha principal ferramenta de trabalho. Conheço o problema por dentro, porque estou na operação; a IA me permite ir do diagnóstico ao sistema funcionando.",
  ],
  timeline: [
    { when: "Início", what: "Design gráfico", text: "Identidade visual, peças e o olhar para interface que uso até hoje." },
    { when: "Depois", what: "Marketing digital", text: "Campanhas, conteúdo e o primeiro contato com dados e métricas." },
    { when: "4+ anos", what: "Operações de e-commerce", text: "Expedição, marketplaces e processos." },
    { when: "Agora", what: "Sistemas com IA", text: "Uma plataforma em uso diário, construída com agentes de IA." },
    { when: "Em curso", what: "Tecnologia da Informação, UNIVESP", text: "Bacharelado, 4º semestre." },
  ],
  photoAlt: "Foto de Gabriel Anderson Filho",
};

export const contact: { title: string; lead: string; links: { label: string; detail: string; href: string; brand?: BrandName; download?: boolean }[] } = {
  title: "Vamos conversar?",
  lead:
    "Se a sua empresa tem processos que travam, dados em que ninguém confia ou trabalho manual demais, eu gosto desse tipo de problema. O jeito mais rápido de falar comigo é pelo LinkedIn.",
  links: [
    { label: "GitHub", detail: "Código deste site e das versões de demonstração", href: LINKS.github, brand: "github" },
    { label: "X", detail: "O que estou construindo com IA, todo dia", href: LINKS.x, brand: "x" },
    { label: "Currículo", detail: "PDF para salvar ou imprimir", href: LINKS.cv, download: true },
  ],
};
