/* Hope SaaS: a plataforma de gestão (Expedição, Conciliação Shopee e Etiquetas num login só).
   As telas são o próprio sistema, em modo demonstração (dados gerados no navegador, sem banco),
   publicado em public/demo/hope por `npm run build:hope-demo`. */
import type { Project } from "../types";
import { HOPE_DEMO_BASE, LiveDemo } from "../../work/LiveDemo";

const live = (path: string, title: string) =>
  function LiveScreen({ inVisor }: { inVisor: boolean }) {
    return <LiveDemo path={path} title={title} inVisor={inVisor} />;
  };

const hopeScreen = (id: string, label: string, url: string, hint: string, path: string, title: string) => ({
  id,
  label,
  url,
  hint,
  Component: live(path, title),
  hopeDemo: { path, title },
});

const project: Project = {
  id: "hope-saas",
  order: 1,
  layout: "feature",
  kicker: "01 · Plataforma de gestão",
  title: "Hope SaaS",
  lead: "Expedição, devoluções e o financeiro da Shopee num painel só. O que você vê ao lado é o sistema de verdade, em modo demonstração.",
  story: {
    before:
      "O UpSeller só registra um log de atividades, a Shopee aprova devoluções sozinha e o extrato da carteira traz descontos sem explicação. Conferir tudo à mão era inviável.",
    after:
      "Um painel com um login só. A liderança acompanha o dia ao vivo, cada devolução tem dono e prazo, e o financeiro vê de onde vem cada real que entra e sai da Shopee.",
    result:
      "A produtividade passou a ser medida pedido a pedido, e as taxas da Shopee, conferidas ao centavo.",
  },
  modules: [
    {
      name: "Expedição",
      text: "O dia ao vivo: o que falta sair, o ritmo de cada operador contra a meta e a hora em que a fila acaba. Cada devolução fica ligada a quem separou o pedido, com prazo para contestar.",
      areas: [
        { label: "Visão Geral", screen: "visao-geral" },
        { label: "Devoluções", screen: "devolucoes" },
        { label: "Desempenho", screen: "desempenho" },
        { label: "Operadores" },
        { label: "Busca de pedido" },
        { label: "Previsão" },
        { label: "Planejamento" },
        { label: "Relatórios" },
        { label: "Metas" },
        { label: "Modo TV", screen: "modo-tv" },
      ],
    },
    {
      name: "Conciliação Shopee",
      text: "Explica cada real que a Shopee credita e desconta, nas duas lojas, pela API oficial. Refaz a taxa de cada pedido e fecha a semana para a diretoria.",
      areas: [
        { label: "Semana", screen: "conciliacao" },
        { label: "Fechamento" },
        { label: "Extrato" },
        { label: "Acelera" },
        { label: "Afiliados" },
        { label: "Taxas", screen: "taxas" },
        { label: "Importações" },
      ],
    },
    {
      name: "Etiquetas",
      text: "As etiquetas de cada volume dos pedidos B2B, a partir do PDF da nota fiscal, e um Modo Livre para o resto. Está no card 05, com a demonstração.",
      areas: [{ label: "Por nota fiscal" }, { label: "Modo Livre" }],
    },
    {
      name: "Base da plataforma",
      text: "Um login para todos os módulos, com MFA, perfil por módulo e histórico de quem mudou o quê.",
      areas: [
        { label: "Usuários e perfis" },
        { label: "Histórico de alterações" },
        { label: "Dispositivos pareados" },
        { label: "Notificações" },
      ],
    },
  ],
  modulesNote: "Próximo módulo: clientes e representantes, num mapa com os dados do Omie.",
  context: [
    "A operação expede de 700 a 1.500 pedidos por dia útil, quase todos da Shopee, em duas lojas. O Hope SaaS começou como o painel da liderança da expedição e virou a plataforma da empresa: cada ferramenta nova entra como módulo, com o mesmo login, as mesmas permissões e a mesma auditoria.",
    "Expedição: pedidos separados, ritmo de cada operador contra a meta, previsão de término e o Modo TV do galpão. Desde dezembro de 2026, a fila do dia vem da API oficial da Shopee pelo Gateway (card 03), a cada 5 minutos, e não mais de um raspador manual que lia a tela do ERP. A troca veio de uma medição: em 14 dias úteis, um em cada quatro pedidos bipados nunca tinha aparecido na fila raspada.",
    "Devoluções e desempenho: devolução é onde a loja mais perde dinheiro, quase sempre por erro de separação, como quantidade errada, item trocado ou embalagem fraca. O painel busca cada devolução na Shopee, acha pelo rastreio a bipagem que a originou (operador, bancada e hora) e coloca o caso numa fila com prazo, para contestar antes que a Shopee decida sozinha. Os erros por operador vão para a tela de Desempenho, usada no feedback da semana.",
    "Conciliação Shopee: o extrato da carteira traz lançamentos genéricos, como \"Ajuste do Shopee Acelera\", e só em quatro dias de outubro foram 615 saídas. O módulo lê carteira, renda por pedido e adiantamentos pela API, explica cada lançamento e refaz a taxa de cada pedido com a regra da Shopee. Toda segunda, a diretoria abre o painel e vê a semana anterior fechada.",
    "Estado atual: em produção desde novembro de 2026, com mais de 40 migrações no banco e 1.150 testes automatizados no painel. Convive com o painel antigo enquanto as máquinas do galpão passam para a credencial própria. A demonstração ao lado roda inteira no seu navegador, com dados fictícios gerados na hora.",
  ],
  concepts: [
    {
      title: "Ritmo com uma definição só",
      text: "Num mesmo instante, duas telas mostravam 48,9/h e 39,2/h, porque cada uma calculava de um jeito. Hoje o ritmo vive em um único arquivo, e todas as telas usam a mesma função.",
    },
    {
      title: "Ninguém fica vermelho por desempenho",
      text: "Até 15% abaixo da meta não tem cor; abaixo disso, âmbar. Vermelho é só para falha de sistema. Em dia de fila curta todo mundo cai junto, sem ser culpa de ninguém.",
    },
    {
      title: "A taxa de cada pedido, refeita",
      text: "Valores em centavos inteiros, nunca em ponto flutuante. A taxa da Shopee é refeita pedido a pedido (porcentagem, valor fixo por faixa de preço, cupom da loja fora da conta) e comparada com o que foi cobrado. Na amostra de outubro, 600 de 600 fecharam.",
    },
    {
      title: "Uma porta só para a Shopee",
      text: "Só o Gateway Shopee (card 03) fala com a API da Shopee. Ele roda num servidor com IP fixo em São Paulo, porque a Shopee pode exigir endereços declarados, guarda os tokens cifrados e grava no banco por funções próprias. O painel nunca vê um token.",
    },
    {
      title: "Segurança no banco, não só na tela",
      text: "As permissões são impostas pelo Postgres (RLS por perfil e por módulo), com MFA obrigatório para administração e liderança. A auditoria é feita por trigger, então o histórico não depende da interface.",
    },
    {
      title: "Modo TV sem login de pessoa",
      text: "A TV do galpão mostra um código, um administrador aprova e o aparelho entra com credencial própria, só de leitura e revogável na hora. Nenhuma sessão pessoal fica esquecida no galpão.",
    },
  ],
  stack: ["React 19", "TypeScript", "TanStack Query", "Supabase (Postgres, Auth, RLS)", "Node.js na Fly.io", "API da Shopee", "Vitest"],
  metrics: [
    { label: "Telas", value: "30+", sub: "em 3 módulos, com Modo TV e login com MFA" },
    { label: "Testes automatizados", value: "1.150", sub: "no painel, todos passando" },
    { label: "Taxas conferidas", value: "600/600", sub: "pedidos batem com a tabela da Shopee" },
  ],
  arch: [
    "Tela não fala com o banco: só a pasta de dados de cada módulo usa o Supabase, e o lint barra o resto.",
    "Cada módulo declara as telas num lugar só; menu, paleta de comandos e permissões leem dali.",
    "O Gateway Shopee, um serviço próprio em Node (Fly.io, IP fixo), é a única porta para a API da Shopee: sincroniza fila, carteira, renda, taxas e devoluções, e roda o motor de previsão a cada 5 minutos.",
    "O banco aplica RLS por perfil e por módulo e exige MFA; toda alteração gera auditoria.",
    "Uma variável de ambiente troca a fonte: dados de demonstração (esta página) ou dados reais.",
  ],
  repo: "https://github.com/gabenderf/hope-saas-demo",
  demoUrl: `${HOPE_DEMO_BASE}expedicao`,
  screens: [
    hopeScreen("visao-geral", "Visão Geral", "hope / expedição", "Sistema real · navegue à vontade", "expedicao", "Hope SaaS: Visão Geral"),
    hopeScreen("devolucoes", "Devoluções", "hope / expedição / devoluções", "Sistema real · modo demo", "expedicao/devolucoes", "Hope SaaS: Devoluções"),
    hopeScreen("desempenho", "Desempenho", "hope / expedição / desempenho", "Sistema real · modo demo", "expedicao/desempenho", "Hope SaaS: Desempenho"),
    hopeScreen("conciliacao", "Conciliação", "hope / conciliação / semana", "Sistema real · modo demo", "conciliacao/semana", "Hope SaaS: Conciliação, Semana"),
    hopeScreen("taxas", "Taxas", "hope / conciliação / taxas", "Sistema real · modo demo", "conciliacao/taxas", "Hope SaaS: Conciliação, Taxas"),
    hopeScreen("modo-tv", "Modo TV", "hope / tv", "A tela da TV do galpão", "tv", "Hope SaaS: Modo TV"),
  ],
};

export default project;
