/* Gerador de etiquetas B2B: hoje o módulo Etiquetas do Hope SaaS (src/features/labels).
   As telas são o próprio SaaS em modo demonstração (public/demo/hope). A aba "Por nota fiscal"
   abre preenchida com uma nota fictícia, para as etiquetas aparecerem sem precisar de um PDF. */
import type { Project } from "../types";
import { HOPE_DEMO_BASE, LiveDemo } from "../../work/LiveDemo";

/** Nota fictícia: cliente, CNPJ (com dígito verificador inválido de propósito) e endereço inventados. */
const NOTA_EXEMPLO: [rotulo: string, valor: string][] = [
  ["Razão social ou nome", "CLINICA EXEMPLO LTDA"],
  ["CNPJ ou CPF", "12345678000190"],
  ["Logradouro e número", "RUA DAS ACACIAS, 100"],
  ["Bairro", "CENTRO"],
  ["Cidade/UF", "CAMPINAS/SP"],
  ["Número da NF", "000123"],
  ["Volumes", "40"],
];

/**
 * Preenche o formulário do módulo dentro do iframe (mesma origem). A rota é carregada sob demanda,
 * então espera os campos aparecerem. Usa o setter nativo e um evento `input`, como faria a digitação,
 * para o React do app aceitar o valor. Sem CEP de propósito: ele dispararia a busca no ViaCEP.
 */
function preencherNota(doc: Document) {
  const campo = (rotulo: string) => {
    const label = [...doc.querySelectorAll("label")].find((l) => l.textContent?.replace("*", "").trim() === rotulo);
    const alvo = label?.htmlFor ? doc.getElementById(label.htmlFor) : null;
    return alvo instanceof (doc.defaultView?.HTMLInputElement ?? HTMLInputElement) ? alvo : null;
  };
  const aplicar = (): boolean => {
    const primeiro = campo(NOTA_EXEMPLO[0][0]);
    if (!primeiro) return false;
    if (primeiro.value) return true; // a pessoa já começou a digitar
    for (const [rotulo, valor] of NOTA_EXEMPLO) {
      const input = campo(rotulo);
      if (!input) continue;
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")?.set;
      setter?.call(input, valor);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return true;
  };
  if (aplicar() || !doc.body) return;
  const obs = new MutationObserver(() => {
    if (aplicar()) {
      obs.disconnect();
      clearTimeout(limit);
    }
  });
  obs.observe(doc.body, { childList: true, subtree: true });
  const limit = setTimeout(() => obs.disconnect(), 8000);
}

function PorNota({ inVisor }: { inVisor: boolean }) {
  return <LiveDemo path="etiquetas" title="Hope SaaS: Etiquetas por nota fiscal" onReady={preencherNota} inVisor={inVisor} />;
}
function ModoLivre({ inVisor }: { inVisor: boolean }) {
  return <LiveDemo path="etiquetas/livre" title="Hope SaaS: Etiquetas, Modo Livre" inVisor={inVisor} />;
}

const project: Project = {
  id: "etiquetas",
  order: 5,
  layout: "feature",
  kicker: "05 · Módulo do Hope SaaS",
  title: "Gerador de etiquetas B2B",
  lead: "Cria as etiquetas de todos os volumes de um pedido B2B a partir do PDF da nota fiscal. Começou como ferramenta separada e hoje é um módulo do Hope SaaS.",
  story: {
    before: "Os pedidos B2B precisam sair com cada volume identificado, e montar isso à mão era lento e sujeito a erro.",
    after:
      "Você carrega o PDF da nota fiscal e o módulo preenche cliente, nota e quantidade de volumes sozinho e cria todas as etiquetas, com logo, numeração do volume (01/40, 02/40…), lote e validade.",
    result: "Rastreabilidade de lote e validade em cada volume, o que é essencial para quem distribui produto cirúrgico.",
  },
  context: [
    "Pedido B2B sai em vários volumes, e cada um precisa ir identificado: para quem vai, de qual nota é, qual volume da sequência e de qual lote. Montar isso à mão, volume por volume, era lento e deixava espaço para erro.",
    "O gerador nasceu como ferramenta separada e, em novembro de 2026, virou um módulo do Hope SaaS, com o mesmo login, as mesmas permissões e a mesma auditoria do resto da plataforma. A leitura da nota e o desenho da etiqueta vieram sem mudança de regra e foram conferidos contra a versão antiga em 170 notas reais, com o mesmo resultado.",
    "Na mudança ficou só o que a expedição usa: a leitura do PDF da DANFE, porque o XML nunca era usado, e um Modo Livre para o que não tem nota, com texto formatado, cópias e ajuste automático ao tamanho da etiqueta.",
    "O que você vê ao lado é o módulo de verdade, em modo demonstração, já preenchido com uma nota fictícia. Dá para mudar o cliente, a quantidade de volumes e o tamanho da etiqueta, ou abrir o Modo Livre.",
  ],
  concepts: [
    {
      title: "Lê a DANFE pela posição do texto",
      text: "O PDF não tem campos: o texto é localizado pela posição na página, com regras de recuperação para quando o leiaute da DANFE muda de um emissor para outro.",
    },
    {
      title: "Porte conferido nota a nota",
      text: "Antes de trocar a ferramenta antiga pelo módulo, as duas leram as mesmas 170 notas reais e deram o mesmo resultado. A única diferença aceita foi uma correção: o mês de fabricação de nota emitida no dia 1º.",
    },
    {
      title: "Numeração sem pular volume",
      text: "As etiquetas saem em sequência (01/40, 02/40…) a partir da quantidade de volumes da nota. Ninguém digita volume por volume.",
    },
    {
      title: "Texto que cabe na etiqueta",
      text: "A fonte se ajusta ao tamanho escolhido, de 60 x 30 mm a 100 x 150 mm ou sob medida, para nenhum dado ser cortado na impressão.",
    },
    {
      title: "Só carrega o que usa",
      text: "O leitor de PDF só é baixado quando alguém abre uma nota. Quem usa só o Modo Livre não espera por ele.",
    },
  ],
  stack: ["React 19", "TypeScript", "pdf.js", "ViaCEP", "Supabase (Auth e permissões)"],
  metrics: [
    { label: "Notas conferidas", value: "170", sub: "mesmo resultado da versão antiga" },
    { label: "Tamanhos de etiqueta", value: "5", sub: "de 60 x 30 a 100 x 150 mm, ou sob medida" },
  ],
  arch: [
    "O PDF da DANFE é lido no navegador e vira destinatário, CNPJ, endereço, número da nota e quantidade de volumes; o CEP completa o endereço pelo ViaCEP.",
    "Mês e ano de fabricação, validade e lote são preenchidos na tela, e o lote pode ser gerado ali mesmo.",
    "Uma etiqueta é montada por volume, com o logo da empresa e a numeração da sequência.",
    "A impressão sai no tamanho do rolo da impressora térmica.",
    "A tela fica atrás da permissão etiquetas.ver, como qualquer módulo da plataforma.",
  ],
  repo: "https://github.com/gabenderf/hope-saas-demo/tree/main/src/features/labels",
  demoUrl: `${HOPE_DEMO_BASE}etiquetas`,
  screens: [
    {
      id: "nota",
      label: "Por nota fiscal",
      url: "hope / etiquetas / por nota fiscal",
      hint: "Sistema real · nota fictícia",
      Component: PorNota,
      hopeDemo: { path: "etiquetas", title: "Hope SaaS: Etiquetas por nota fiscal", onReady: preencherNota },
    },
    {
      id: "livre",
      label: "Modo Livre",
      url: "hope / etiquetas / modo livre",
      hint: "Sistema real · digite um texto",
      Component: ModoLivre,
      hopeDemo: { path: "etiquetas/livre", title: "Hope SaaS: Etiquetas, Modo Livre" },
    },
  ],
};

export default project;
