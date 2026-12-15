import type { Dia } from "./model";
import { hm } from "./model";

/* ---------- Simulador: cenários do briefing (rodados no motor real) ---------- */

export interface EstadoSim {
  pessoas: number;
  ritmo: number;
  obrigatorios: number;
  adiantamento: number;
  agora: number;
  dia: Dia;
  chegadas: boolean;
}

export interface Cenario {
  id: string;
  label: string;
  descricao: string;
  estado: EstadoSim;
  /** término p50 que o motor real devolveu; null = derivado da própria fórmula */
  esperado: string | null;
}

export const CENARIOS: Cenario[] = [
  {
    id: "congelada",
    label: "Meta 07:59",
    descricao: "Terça, primeira coleta de dados do dia: 640 obrigatórios, 372 para depois, fator 1,175.",
    estado: { pessoas: 3, ritmo: 35, obrigatorios: 640, adiantamento: 372, agora: hm(7, 59), dia: "ter", chegadas: true },
    esperado: "14:40",
  },
  {
    id: "viva",
    label: "Viva 11:20",
    descricao: "Previsão recalculada às 11:20 com 265 obrigatórios, sem projeção de chegadas.",
    estado: { pessoas: 3, ritmo: 35, obrigatorios: 265, adiantamento: 326, agora: hm(11, 20), dia: "ter", chegadas: false },
    esperado: "13:55",
  },
  {
    id: "viva4",
    label: "Viva, 4 pessoas",
    descricao: "Mesmo cenário das 11:20, com mais uma pessoa na bancada.",
    estado: { pessoas: 4, ritmo: 35, obrigatorios: 265, adiantamento: 326, agora: hm(11, 20), dia: "ter", chegadas: false },
    esperado: "13:15",
  },
  {
    id: "viva5",
    label: "Viva, 5 a 40/h",
    descricao: "Cinco pessoas a 40 pedidos por hora.",
    estado: { pessoas: 5, ritmo: 40, obrigatorios: 265, adiantamento: 326, agora: hm(11, 20), dia: "ter", chegadas: false },
    esperado: "12:40",
  },
  {
    id: "leve",
    label: "Dia leve 14:00",
    descricao: "40 obrigatórios às 14:00: o ritmo necessário cairia a 3,6/h, e o piso segura em 35.",
    estado: { pessoas: 3, ritmo: 35, obrigatorios: 40, adiantamento: 410, agora: hm(14, 0), dia: "ter", chegadas: false },
    esperado: "14:25",
  },
  {
    id: "borda",
    label: "Borda 17:05",
    descricao: "900 obrigatórios com 3 pessoas a 35/h: o passo das 17:00 zera a fila e o crédito vai para 17:05.",
    estado: { pessoas: 3, ritmo: 35, obrigatorios: 900, adiantamento: 0, agora: hm(7, 59), dia: "ter", chegadas: false },
    esperado: null,
  },
];

/* ---------- Plausível e errado ---------- */

export type CategoriaCaso = "coleta" | "dados" | "calculo";

export interface Valor {
  valor: string;
  legenda: string;
  /** número comparável (para as barras) */
  num?: number;
}

export interface Caso {
  id: string;
  categoria: CategoriaCaso;
  titulo: string;
  parecia: Valor;
  certo: Valor;
  /** a comparação entre duas fontes que revelou o erro */
  fonte: string;
  como: string;
  efeito?: string;
}

export const CATEGORIAS: { value: "all" | CategoriaCaso; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "coleta", label: "Coleta de dados" },
  { value: "dados", label: "Dados" },
  { value: "calculo", label: "Cálculo" },
];

export const CASOS: Caso[] = [
  {
    id: "tela",
    categoria: "coleta",
    titulo: "Tela errada",
    parecia: { valor: "6", legenda: "pedidos lidos", num: 6 },
    certo: { valor: "1.250", legenda: "pedidos no dia", num: 1250 },
    fonte: "leitura do raspador contra o volume do dia",
    como: "Raspar a tela errada devolve um número pequeno, bem formatado, sem erro algum. Só a comparação com o tamanho conhecido do dia mostra que 6 não pode ser a fila.",
  },
  {
    id: "subaba",
    categoria: "coleta",
    titulo: "Sub-aba errada",
    parecia: { valor: "567", legenda: "pedidos da sub-aba padrão", num: 567 },
    certo: { valor: "852", legenda: "pedidos da etapa inteira", num: 852 },
    fonte: "sub-aba padrão contra a sub-aba \"Todos\" da mesma etapa",
    como: "O total do rodapé confirmava a metade lida, então o capturado batia com o esperado. A etapa inteira só aparece na sub-aba \"Todos\"; depois disso, o raspador passou a abortar quando não conseguia selecioná-la.",
  },
  {
    id: "oculta",
    categoria: "coleta",
    titulo: "Aba em segundo plano",
    parecia: { valor: "69", legenda: "pedidos capturados", num: 69 },
    certo: { valor: "258", legenda: "pedidos esperados", num: 258 },
    fonte: "capturado contra o total esperado do rodapé",
    como: "Com a janela oculta a lista não renderiza. O raspador passou a parar de rolar, pedir foco e, se esgotasse 60 s, gravar o snapshot como incompleto com o motivo janela_oculta, em vez de entregar 69 como se fosse tudo.",
  },
  {
    id: "coberta",
    categoria: "coleta",
    titulo: "Janela apenas coberta",
    parecia: { valor: "106", legenda: "pedidos capturados", num: 106 },
    certo: { valor: "190", legenda: "pedidos esperados", num: 190 },
    fonte: "comparação entre o que estava visível e o que estava coberto",
    como: "Dois dias de teoria sobre a lista que \"se reseta\" foram resolvidos numa tarde com dois scripts de diagnóstico. A hipótese refutada ficou documentada junto da medição.",
  },
  {
    id: "chave",
    categoria: "dados",
    titulo: "Cruzar por uma chave só",
    parecia: { valor: "46", legenda: "bipagens que casaram", num: 46 },
    certo: { valor: "102", legenda: "bipagens no total", num: 102 },
    fonte: "bipagens contra a fila, por rastreio e por nº do pedido",
    como: "Com uma chave só, de 102 bipagens apenas 46 casavam, e o erro crescia ao longo do dia. A chave dupla (rastreio e nº do pedido) fecha 102 de 102.",
    efeito: "Fila cerca de 10% inflada.",
  },
  {
    id: "teto",
    categoria: "dados",
    titulo: "Teto de 1.000 linhas",
    parecia: { valor: "1.000", legenda: "linhas lidas", num: 1000 },
    certo: { valor: "1.160", legenda: "pedidos capturados", num: 1160 },
    fonte: "count(fila_do_dia) contra a soma de total_capturado da mesma rodada",
    como: "O PostgREST corta em 1.000 linhas sem avisar. A coleta de dados tinha capturado 1.160 de 1.160 e o banco estava certo; quem truncava era o SELECT. Resultado de exatamente 1.000 linhas é suspeito, nunca resultado.",
    efeito: "Obrigatórios congelados em 981 em vez de 1.088; ritmo necessário 41,5/h em vez de 39,6/h; 160 chegadas futuras inventadas.",
  },
  {
    id: "ritmo",
    categoria: "calculo",
    titulo: "Dois ritmos com o mesmo nome",
    parecia: { valor: "48,9/h", legenda: "ritmo na aba Previsão" },
    certo: { valor: "39,2/h", legenda: "ritmo na Visão Geral, no mesmo instante" },
    fonte: "duas telas do mesmo painel, no mesmo instante",
    como: "O início da contagem (login ou primeiro bipe) e a agregação (média simples ou total dividido por tempo e pessoas) divergiam. A Previsão passou a replicar a fórmula da Visão Geral: dois números com o mesmo nome destroem a confiança nos dois.",
  },
  {
    id: "fila",
    categoria: "calculo",
    titulo: "Avaliar a fila inteira",
    parecia: { valor: "não fecha", legenda: "sobram 215, ritmo necessário 80,6/h" },
    certo: { valor: "fecha", legenda: "só 6 dos 387 pendentes vencem hoje" },
    fonte: "obrigatório (vence hoje) contra a fila inteira",
    como: "Às 16h03, 373 dos 387 pendentes eram adiantamento da terça. A capacidade passou a ser avaliada sobre o obrigatório, e as chegadas ficam fora da simulação dele.",
  },
  {
    id: "almoco",
    categoria: "calculo",
    titulo: "Almoço descontado duas vezes",
    parecia: { valor: "15h15", legenda: "término com parada das 13h às 14h" },
    certo: { valor: "14h15", legenda: "término sem parada (700 pedidos, 3 pessoas a 35/h)" },
    fonte: "teste do motor: a dupla contagem do almoço",
    como: "O ritmo real já contém almoço e pausas; parar a simulação das 13h às 14h inflava a previsão em uma hora inteira. O padrão é ritmo_inclui_pausas, escrito como !== false para que uma configuração sem a coluna não caia na dupla contagem.",
  },
];

