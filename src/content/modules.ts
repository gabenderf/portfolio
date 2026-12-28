/**
 * SaaS Hope: os módulos, na ordem da troca de módulo do próprio painel, e as telas de cada um.
 * `path` é a rota dentro da demonstração (public/demo/hope). Tela sem rota não entra aqui.
 */
export type ShapeId = "fila" | "quadro" | "bobinas" | "barras" | "contas" | "acesso";

export interface Screen {
  label: string;
  path: string;
  /** O que a pessoa faz ou descobre nesta tela. */
  text: string;
}

export interface Module {
  id: string;
  name: string;
  headline: string;
  before: string;
  now: string;
  /** Um fato medido ou conferido. */
  proof: string;
  since: string;
  state: "uso" | "implantacao";
  screens: Screen[];
  /** Partes que existem no menu mas estão desligadas até a regra ficar definida. */
  pending?: string;
  decisions: { title: string; text: string }[];
  shape: ShapeId;
  /** Legenda da figura feita com os pontos. */
  figure: string;
}

export const MODULES: Module[] = [
  {
    id: "expedicao",
    name: "Expedição",
    headline: "O dia do galpão, ao vivo.",
    before:
      "O ERP só guardava um log de atividades. Ninguém sabia o ritmo de cada bancada nem a que horas a fila ia acabar.",
    now:
      "A liderança vê o que falta sair, o ritmo de cada operador contra a meta e a hora prevista para o fim da fila. Cada devolução fica ligada a quem separou o pedido, com prazo para contestar.",
    proof: "A fila é relida na Shopee a cada 5 minutos, nas duas lojas.",
    since: "No ar desde novembro de 2026",
    state: "uso",
    screens: [
      { label: "Visão Geral", path: "expedicao", text: "A fila de hoje, o ritmo da equipe e os avisos do dia." },
      { label: "Operadores", path: "expedicao/operadores", text: "Ritmo, bancada e histórico de cada pessoa." },
      { label: "Produtos", path: "expedicao/produtos", text: "O que mais sai e os pedidos com mais de um item." },
      { label: "Atividade", path: "expedicao/atividade", text: "Cada bipe em tempo real e a busca de quem separou um pedido." },
      { label: "Devoluções", path: "expedicao/devolucoes", text: "A fila de casos com o prazo da Shopee para contestar." },
      { label: "Desempenho", path: "expedicao/desempenho", text: "Produtividade e erros, para o feedback da semana." },
      { label: "Previsão", path: "expedicao/previsao", text: "A que horas a fila obrigatória acaba." },
      { label: "Planejamento", path: "expedicao/planejamento", text: "Comparação entre meses e projeção do mês atual." },
      { label: "Relatórios", path: "expedicao/relatorios", text: "Produtividade por período, com hora extra à parte." },
      { label: "Metas", path: "expedicao/metas", text: "A meta do dia, que chega às bancadas em até um minuto." },
      { label: "Modo TV", path: "tv", text: "O painel da parede do galpão." },
    ],
    decisions: [
      {
        title: "O ritmo tem uma definição só",
        text: "Num mesmo instante, duas telas mostravam 48,9/h e 39,2/h, porque cada uma calculava de um jeito. Hoje a fórmula vive em um arquivo e todas as telas usam a mesma função.",
      },
      {
        title: "Ninguém fica vermelho por desempenho",
        text: "Até 15% abaixo da meta não tem cor; abaixo disso, âmbar. Vermelho é só para falha de sistema. Em dia de fila curta todos caem juntos, sem ser culpa de ninguém.",
      },
      {
        title: "A TV não usa o login de ninguém",
        text: "Ela mostra um código, um administrador aprova e o aparelho entra com credencial própria, só de leitura e revogável na hora.",
      },
    ],
    shape: "fila",
    figure: "A fila do dia, encolhendo até a hora prevista para acabar.",
  },
  {
    id: "b2b",
    name: "Pedidos B2B",
    headline: "Do ERP para a máquina, sem digitar de novo.",
    before:
      "Os pedidos de clínicas e hospitais eram copiados à mão do Omie para um quadro no Trello. Nada dizia se a produção daria conta do prazo.",
    now:
      "O pedido vira cartão sozinho quando chega à etapa de produção no Omie. O quadro cruza os prazos com a capacidade medida das máquinas e avisa, no próprio cartão, o que não fica pronto a tempo.",
    proof: "O Omie é lido sozinho a cada 15 minutos.",
    since: "No ar desde 17 de dezembro de 2026",
    state: "implantacao",
    screens: [
      { label: "Quadro", path: "b2b", text: "Os pedidos por etapa. Arraste um cartão ou abra para ver nota, etiquetas e impressão." },
      { label: "Fila das máquinas", path: "b2b/producao", text: "O que cada setor tem pela frente e quando termina." },
      { label: "Indicadores", path: "b2b/indicadores", text: "Tempo em cada etapa e entregas por semana." },
      { label: "Produtos e prazos", path: "b2b/configuracao", text: "Fardo, máquina e folga de cada produto." },
    ],
    pending: "Amostras e Estoque já existem no menu, desligados até a regra de cada um ficar definida.",
    decisions: [
      {
        title: "O ERP avisa, o quadro decide",
        text: "Pedido faturado no Omie só ganha um selo no cartão. A etapa só anda no quadro, por quem está com a mercadoria na frente.",
      },
      {
        title: "A capacidade é medida, não digitada",
        text: "A fila usa o que cada setor produziu nos últimos 60 dias lançados. Quando a máquina rende mais ou menos, os prazos mudam junto.",
      },
      {
        title: "Uma folha por produto",
        text: "“Imprimir pedido” sai em etiqueta de 10 x 15 cm, uma por linha, com o tipo de rolo em destaque para quem está na máquina.",
      },
    ],
    shape: "quadro",
    figure: "Sete colunas, da produção à entrega. Cada bloco é um pedido.",
  },
  {
    id: "producao",
    name: "Produção",
    headline: "A folha de papel vira indicador.",
    before:
      "Os operadores anotam a produção à mão. As folhas iam para uma planilha, longe dos pedidos e dos prazos.",
    now:
      "A liderança lança tudo pelo teclado, no formato da folha. O painel calcula rolos, pacotes, perdas e hora extra, mede a capacidade de cada setor e mostra em que faixa do programa de performance cada pessoa está.",
    proof: "253 dias de histórico importados e conferidos com a planilha, mês a mês.",
    since: "No ar desde 17 de dezembro de 2026",
    state: "implantacao",
    screens: [
      { label: "Painel", path: "producao", text: "Produção por dia, setor, máquina e operador." },
      { label: "Performance", path: "producao/performance", text: "A faixa de cada pessoa e o que falta para a próxima." },
      { label: "Lançar produção", path: "producao/lancar", text: "Enter salva a linha e já abre a seguinte preenchida." },
      { label: "Abonos", path: "producao/abonos", text: "Dia de máquina parada: a liderança pede, o administrador decide." },
      { label: "Cadastros", path: "producao/cadastros", text: "Operadores, máquinas, parâmetros e metas." },
    ],
    decisions: [
      {
        title: "Hora extra sai pela parte do tempo",
        text: "Uma bobina das 14h às 17h10, com expediente até 17h, tem 10 de 190 minutos fora dele. Só essa parte sai da média.",
      },
      {
        title: "Máquina parada não derruba a pessoa",
        text: "O dia de manutenção pode ser abonado, com o motivo escrito e a decisão registrada no histórico.",
      },
    ],
    shape: "bobinas",
    figure: "As bobinas de papel das rebobinadeiras, vistas de lado.",
  },
  {
    id: "etiquetas",
    name: "Etiquetas",
    headline: "Uma nota entra, todas as etiquetas saem.",
    before: "Cada volume de um pedido B2B precisa sair identificado, e montar isso à mão era lento e sujeito a erro.",
    now:
      "O módulo lê o PDF da nota, preenche cliente, número e volumes e monta uma etiqueta por volume (01/40, 02/40…), com lote e validade. Para o que não tem nota, há o Modo Livre.",
    proof: "170 notas reais lidas com o mesmo resultado da ferramenta antiga.",
    since: "No ar desde novembro de 2026",
    state: "uso",
    screens: [
      { label: "Por nota fiscal", path: "etiquetas", text: "Já aberta com uma nota fictícia. Mude os volumes e veja a sequência." },
      { label: "Modo Livre", path: "etiquetas/livre", text: "Escreva o que quiser; a fonte se ajusta ao tamanho." },
    ],
    decisions: [
      {
        title: "Lê a nota pela posição do texto",
        text: "O PDF não tem campos. Cada dado é localizado pelo lugar na página, com regras de recuperação para quando o leiaute muda de um emissor para outro.",
      },
      {
        title: "Só baixa o que usa",
        text: "O leitor de PDF só é carregado quando alguém abre uma nota. Quem usa o Modo Livre não espera por ele.",
      },
    ],
    shape: "barras",
    figure: "O código de barras de um volume.",
  },
  {
    id: "conciliacao",
    name: "Conciliação Shopee",
    headline: "Cada centavo que a Shopee desconta, explicado.",
    before:
      "O extrato da carteira traz lançamentos genéricos, como “Ajuste do Shopee Acelera”. Em quatro dias de outubro foram 615 saídas para entender à mão.",
    now:
      "O módulo lê carteira, renda e adiantamentos pela API oficial, explica cada lançamento e refaz a taxa de cada pedido com a tabela da Shopee. Na segunda-feira, a diretoria abre a semana anterior já fechada.",
    proof: "600 de 600 pedidos da amostra de outubro bateram ao centavo.",
    since: "No ar desde novembro de 2026",
    state: "uso",
    screens: [
      { label: "Semana", path: "conciliacao/semana", text: "O relatório que a diretoria abre na segunda." },
      { label: "Visão geral", path: "conciliacao", text: "Entradas, saídas e o que ainda não fecha." },
      { label: "Fechamento", path: "conciliacao/fechamento", text: "Quanto vendeu, quanto descontaram, quanto pagaram." },
      { label: "Extrato", path: "conciliacao/extrato", text: "Cada lançamento da carteira, com categoria." },
      { label: "Acelera", path: "conciliacao/acelera", text: "Os adiantamentos explicados pedido a pedido." },
      { label: "Afiliados", path: "conciliacao/afiliados", text: "A comissão cobrada contra o relatório mensal." },
      { label: "Taxas", path: "conciliacao/taxas", text: "A taxa cobrada contra a taxa da tabela." },
      { label: "Importações", path: "conciliacao/importacoes", text: "Os exports da Central do Vendedor, quando a API não basta." },
    ],
    decisions: [
      {
        title: "Dinheiro em centavos inteiros",
        text: "Nenhum valor passa por ponto flutuante. A taxa é refeita com porcentagem, valor fixo por faixa e cupom da loja, e só então comparada.",
      },
      {
        title: "Duas fontes antes de confiar",
        text: "A carteira lida pela API foi comparada com o extrato exportado: 2.930 lançamentos iguais antes de a API virar a fonte oficial.",
      },
    ],
    shape: "contas",
    figure: "O cobrado e o calculado, lado a lado. Quando fecha, é um sinal de igual.",
  },
  {
    id: "base",
    name: "Base da plataforma",
    headline: "Um login, uma auditoria, todos os módulos.",
    before: "Cada ferramenta nova começaria do zero: outro login, outra lista de usuários, outro lugar para vazar dado.",
    now:
      "Módulo novo entra com o mesmo login, as mesmas permissões e o mesmo histórico. Quem pode ver o quê é regra do banco, não da tela, e a verificação em duas etapas é obrigatória para administração e liderança.",
    proof: "267 conferências automáticas de quem vê e altera o quê, perfil por perfil.",
    since: "No ar desde novembro de 2026",
    state: "uso",
    screens: [
      { label: "Usuários e perfis", path: "admin/usuarios", text: "Quem entra, com qual perfil e em quais módulos." },
      { label: "Histórico de alterações", path: "admin/historico", text: "Quem mudou o quê, e quando." },
      { label: "Notificações", path: "notificacoes", text: "O que pediu atenção hoje." },
      { label: "Configurações", path: "configuracoes", text: "Conta, aparelhos pareados e preferências." },
    ],
    decisions: [
      {
        title: "Segurança no banco",
        text: "As permissões são impostas pelo Postgres (RLS por perfil e por módulo). A auditoria é escrita por gatilho, então não depende da interface lembrar de registrar.",
      },
      {
        title: "Módulo em teste é invisível",
        text: "Um módulo novo vai para produção só para quem está testando. Para os outros ele não aparece nem no menu, e o banco recusa liberar.",
      },
    ],
    shape: "acesso",
    figure: "Uma chave só para todos os módulos.",
  },
];

export const NEXT_MODULE = "Próximo módulo: clientes e representantes, num mapa com os dados do Omie.";

export const SCREEN_COUNT = MODULES.reduce((n, m) => n + m.screens.length, 0);

/** Tela pela rota do demo: a mais específica cujo caminho contém a rota atual. */
export function findScreen(path: string): { module: Module; screen: Screen } | null {
  const clean = path.replace(/^\/+|\/+$/g, "");
  let best: { module: Module; screen: Screen } | null = null;
  for (const module of MODULES) {
    for (const screen of module.screens) {
      const hit = clean === screen.path || clean.startsWith(`${screen.path}/`);
      if (hit && (!best || screen.path.length > best.screen.path.length)) best = { module, screen };
    }
  }
  return best;
}
