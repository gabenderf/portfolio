/**
 * Todo o texto das seções do site, como dados tipados.
 * Para reescrever o conteúdo, edite só este arquivo: os componentes em src/chrome não têm texto fixo.
 * (Os textos dos projetos ficam em src/projects/<id>/index.ts.)
 */
import type { IconName } from "../chrome/Icons";

export interface NavLinkItem {
  label: string;
  href: string;
}

export type FlowNodeId = "mkt" | "up" | "ext" | "api" | "db" | "motor" | "saas" | "tv";

export interface FlowNode {
  tag: string;
  /** Linhas do rótulo (já quebradas para caber no nó do SVG). */
  lines: string[];
}

export interface ContactCard {
  icon: IconName;
  handle: string;
  title: string;
  desc: string;
  badge: string;
  href: string;
  ariaLabel: string;
  external: boolean;
  featured?: boolean;
  /** Link de arquivo para baixar (atributo download). */
  download?: boolean;
  /** Link ainda não definido: renderiza com data-todo e não navega. */
  todo?: boolean;
}

export interface SiteContent {
  nav: {
    brandName: string;
    brandSurname: string;
    brandMeta: string;
    menuLabel: string;
    sectionsLabel: string;
    links: NavLinkItem[];
    cta: NavLinkItem;
    skipLabel: string;
  };
  hero: {
    status: string;
    titleLine1: string;
    titleLine2: string;
    lead: string;
    primary: NavLinkItem;
    secondary: NavLinkItem;
  };
  about: {
    tag: string;
    title: string;
    paragraphs: string[];
    timelineLabel: string;
    timeline: { when: string; what: string; text: string }[];
    toolsLabel: string;
    tools: { name: string; use: string }[];
    education: { label: string; title: string; text: string };
  };
  work: { tag: string; title: string; lead: string };
  architecture: {
    tag: string;
    title: string;
    lead: string;
    stepsLabel: string;
    steps: { n: string; label: string; title: string; text: string; bullets: string[] }[];
    pipeline: {
      title: string;
      svgLabel: string;
      pauseButton: string;
      playButton: string;
      pauseAria: string;
      nodes: Record<FlowNodeId, FlowNode>;
    };
  };
  how: {
    tag: string;
    title: string;
    lead: string;
    stepsLabel: string;
    exampleLabel: string;
    siteLabel: string;
    castLabel: string;
    role: { label: string; text: string };
    orchestration: { label: string; text: string; linkLabel: string; href: string };
    steps: {
      n: string;
      label: string;
      short: string;
      title: string;
      text: string;
      example: string;
      site: string;
      /** índices em `cast` destacados quando a etapa está ativa. */
      cast: number[];
    }[];
    cast: { who: string; role: string }[];
  };
  toolkit: {
    tag: string;
    title: string;
    lead: string;
    listLabel: string;
    /** sym: símbolo de duas letras, no estilo da tabela periódica. detail: o modelo (ou o papel) que acompanha a ferramenta. */
    items: { sym: string; name: string; detail: string }[];
  };
  principles: {
    tag: string;
    title: string;
    lead: string;
    items: { n: string; title: string; text: string; origin: string[] }[];
  };
  contact: {
    kicker: string;
    title: string;
    lead: string;
    bentoLabel: string;
    cards: ContactCard[];
    status: {
      title: string;
      items: { state: string; tone: "run" | "test" | "none"; text: string }[];
    };
  };
  footer: {
    links: NavLinkItem[];
    name: string;
    surname: string;
    photoAlt: string;
    credit: string;
  };
}

export const site: SiteContent = {
  nav: {
    brandName: "Gabriel",
    brandSurname: "Anderson Filho",
    brandMeta: "Operações · Automação · IA",
    menuLabel: "Menu",
    sectionsLabel: "Seções",
    links: [
      { label: "Sobre", href: "#sobre" },
      { label: "Projetos", href: "#trabalho" },
      { label: "Plataforma", href: "#plataforma" },
      { label: "Como trabalho", href: "#como-trabalho" },
    ],
    cta: { label: "Contato", href: "#contato" },
    skipLabel: "Ir para os projetos",
  },

  hero: {
    status: "Operações de e-commerce · IA aplicada",
    titleLine1: "Entendo o processo.",
    titleLine2: "Depois, construo a solução.",
    lead:
      "Sou Gabriel. Coordeno a operação digital de uma distribuidora e desenvolvo, com IA, as ferramentas que a operação usa todo dia: " +
      "painéis, extensões, automações e previsões. Abaixo estão os sistemas que construí para a expedição da Hope, com as telas reais rodando no seu navegador.",
    primary: { label: "Ver os projetos", href: "#trabalho" },
    secondary: { label: "Sobre mim", href: "#sobre" },
  },

  about: {
    tag: "Sobre",
    title: "Da operação para o código.",
    paragraphs: [
      "Tenho mais de 4 anos de experiência em operações de e-commerce e hoje coordeno a operação digital de uma distribuidora. " +
        "Comecei no design gráfico, passei pelo marketing digital e encontrei nas operações aquilo de que mais gosto: entender por que um processo falha e construir a solução.",
      "Nos últimos tempos, a IA virou minha principal ferramenta de trabalho. Com ela desenvolvo automações, dashboards e ferramentas internas " +
        "que hoje são usadas no dia a dia da empresa. Conheço o problema por dentro, porque estou na operação; a IA me permite ir do diagnóstico ao sistema funcionando.",
    ],
    timelineLabel: "Trajetória",
    timeline: [
      { when: "Início", what: "Design gráfico", text: "Identidade visual, peças e o olhar para interface que uso até hoje." },
      { when: "Depois", what: "Marketing digital", text: "Campanhas, conteúdo e o primeiro contato com dados e métricas." },
      { when: "4+ anos", what: "Operações de e-commerce", text: "Expedição, marketplaces e processos. Hoje coordeno a operação digital de uma distribuidora." },
      { when: "Agora", what: "Ferramentas com IA", text: "Painéis, extensões e automações em uso diário, construídos com agentes de IA." },
    ],
    toolsLabel: "Ferramentas do dia a dia",
    tools: [
      { name: "T3 Code", use: "orquestração de agentes de IA" },
      { name: "Claude Code", use: "desenvolvimento com agentes" },
      { name: "Codex", use: "desenvolvimento com agentes, com o Astra 6.3" },
      { name: "Antigravity", use: "desenvolvimento e revisão" },
      { name: "Gemini e Deepseek", use: "revisão cruzada entre modelos" },
      { name: "Grok", use: "pesquisa e apoio" },
      { name: "n8n", use: "automações e integrações" },
      { name: "Supabase", use: "banco, login e permissões" },
      { name: "React e TypeScript", use: "painéis e interfaces" },
    ],
    education: {
      label: "Formação",
      title: "Bacharelado em Tecnologia da Informação · UNIVESP",
      text: "Cursando o 3º semestre.",
    },
  },

  work: {
    tag: "Projetos",
    title: "Cinco sistemas, uma operação.",
    lead:
      "Construí a Plataforma Hope para um e-commerce que envia de 700 a 1.500 pedidos por dia: da bancada de separação ao financeiro da Shopee. " +
      "As telas abaixo não são prints: são os próprios sistemas, em modo demonstração, com dados fictícios e sem conexão com o banco.",
  },

  architecture: {
    tag: "A plataforma",
    title: "Do pedido no marketplace à tela da liderança.",
    lead:
      "O UpSeller, ERP de terceiros, não tem relatório por operador nem previsão de término, e a Shopee não explica o que desconta. A plataforma junta a bipagem das bancadas com a API oficial da Shopee, guarda no banco e calcula em cima. Cinco passos, na ordem em que o dado anda.",
    stepsLabel: "Passos do fluxo da plataforma",
    steps: [
      {
        n: "01",
        label: "Origem",
        title: "Pedidos e prazo vêm dos marketplaces.",
        text: "A Shopee responde por cerca de 99% dos pedidos, o TikTok Shop por cerca de 1%. O UpSeller agrega os canais e mostra o prazo de envio, que na verdade é definido pela Shopee.",
        bullets: [
          "700 a 1.500 pedidos por dia útil; a terça recebe o acúmulo de domingo e segunda (~1.348).",
          "Fluxo do pedido no UpSeller: Para Emitir, Para Enviar, Para Imprimir, bancada (bipagem), Para Retirada ou Enviado.",
        ],
      },
      {
        n: "02",
        label: "Captura",
        title: "A bancada e a Shopee alimentam o banco.",
        text: "A extensão roda no PC de cada bancada e grava cada bipagem. A fila do dia, a carteira e as devoluções vêm da API oficial da Shopee, lidas por um serviço próprio. Até 8 de dezembro de 2026, quem lia a fila era o coletor, pela tela do ERP.",
        bullets: [
          "Extensão: bipagem em pedidos_separados, entradas e saídas em logs_acesso; lê a meta global a cada 60 s.",
          "Gateway Shopee (Node, Fly.io, IP fixo em São Paulo): fila a cada 5 min; carteira, renda, taxas e devoluções a cada 30 min. Grava no schema shopee, que só ele enxerga.",
        ],
      },
      {
        n: "03",
        label: "Banco",
        title: "O Supabase impõe as regras.",
        text: "Postgres com RLS por perfil, Auth com MFA e Edge Functions. Bipagens e acessos são append-only: o banco recusa UPDATE e DELETE. Quem mudou o quê fica em auditoria, escrita por trigger.",
        bullets: [
          "A carga do dia sai das datas de cada pedido na Shopee cruzadas com a bipagem; o painel lê por public.fila_api_dia, sem ver itens nem rastreio.",
          "Escrevem: extensão (bipagens, acessos), gateway (fila, previsão, carteira, renda, devoluções), SaaS (metas, equipe, usuários, dispositivos, casos de devolução).",
        ],
      },
      {
        n: "04",
        label: "Motor",
        title: "A previsão é uma função pura, em três lugares.",
        text: "Simulação de 5 em 5 minutos sobre a fila pendente. O gateway roda o motor depois de cada leitura da Shopee: congela a meta na primeira rodada do turno e atualiza a previsão viva. O SaaS usa o mesmo código nas telas de Previsão e Planejamento. Calibrado com 15.000 pedidos reais.",
        bullets: [
          "Fonte única em previsao-expedicao; gateway e SaaS carregam cópias, sem build.",
          "A meta publicada usa o p50 (revisado em 18/08/2026).",
        ],
      },
      {
        n: "05",
        label: "Telas",
        title: "Hope SaaS e Modo TV leem do banco.",
        text: "O Hope SaaS é a plataforma da empresa em React 19, com os módulos Expedição, Conciliação Shopee e Etiquetas num login só. O Modo TV é uma rota do próprio SaaS, aberta na TV do galpão com credencial de dispositivo pareada por código. As extensões leem de volta a meta global.",
        bullets: [
          "No ar desde novembro de 2026, com MFA, RLS por perfil e por módulo e auditoria no banco de produção.",
          "Cada módulo novo entra com o mesmo login, as mesmas permissões e a mesma auditoria.",
        ],
      },
    ],
    pipeline: {
      title: "Fluxo da Plataforma Hope · quem escreve, quem lê",
      svgLabel:
        "Diagrama: marketplaces alimentam o UpSeller e a API oficial da Shopee; a extensão das bancadas e o gateway da Shopee gravam no Supabase; o motor de previsão calcula sobre o banco; Hope SaaS e Modo TV mostram o resultado.",
      pauseButton: "Pausar",
      playButton: "Reproduzir",
      pauseAria: "Pausar animação do fluxo de dados",
      nodes: {
        mkt: { tag: "ORIGEM", lines: ["Marketplaces", "Shopee · TikTok"] },
        up: { tag: "TERCEIROS", lines: ["UpSeller", "ERP no Chrome"] },
        ext: { tag: "BANCADAS", lines: ["Extensão das", "bancadas"] },
        api: { tag: "API OFICIAL", lines: ["Gateway", "Shopee"] },
        db: { tag: "SUPABASE", lines: ["Postgres + RLS", "Auth com MFA", "Edge Functions", "views da fila"] },
        motor: { tag: "MOTOR", lines: ["Previsão do dia", "passo de 5 min"] },
        saas: { tag: "TELA", lines: ["Hope SaaS", "painel React"] },
        tv: { tag: "TELA", lines: ["Modo TV", "pareado"] },
      },
    },
  },

  how: {
    tag: "Como trabalho",
    title: "IA como ferramenta, com processo em volta.",
    lead:
      "Uso agentes de IA para escrever o código; o meu trabalho é o que torna o resultado confiável: definir o problema, dividir o trabalho, revisar com outro modelo e provar com testes antes de colocar na operação. " +
      "Este portfólio foi feito do mesmo jeito. Clique numa etapa para ver o exemplo na Plataforma Hope e o que aconteceu aqui.",
    stepsLabel: "Etapas do processo de desenvolvimento",
    exampleLabel: "Na Plataforma Hope",
    siteLabel: "Neste portfólio",
    castLabel: "Quem fez este site",
    role: {
      label: "Meu papel",
      text:
        "Antes de qualquer linha de código, meu trabalho é entender a operação: onde o processo trava, como os marketplaces funcionam e o que a equipe precisa de verdade. " +
        "Depois defino o que o sistema deve entregar, como deve entregar e por quê. Os agentes escrevem o código. " +
        "Eu corrijo toda decisão genérica ou sem contexto e só aprovo o que resolve o problema real da empresa.",
    },
    orchestration: {
      label: "Orquestração de agentes",
      text:
        "Para coordenar modelos de fornecedores diferentes, uso o T3 Code, um painel de código aberto que controla vários agentes de programação num lugar só. " +
        "Cada frente roda numa conversa própria, numa cópia isolada do projeto, e dá para trocar de modelo no meio da tarefa: o Claude escreve, o Gemini revisa e o Deepseek confere. " +
        "Eu acompanho as frentes em paralelo e reviso cada alteração antes de ela entrar no projeto.",
      linkLabel: "Conhecer o T3 Code",
      href: "https://github.com/pingdotgg/t3code",
    },
    steps: [
      {
        n: "01",
        label: "Estudo",
        short: "Antes do código",
        title: "Antes de qualquer agente começar, eu e o orquestrador estruturamos o projeto.",
        text: "Eu entrego todo o contexto: o problema, o que eu preciso e como deve ser. O orquestrador transforma isso na documentação do projeto (tipos, pastas, o que cada frente pode tocar e o que só muda com ele) e cuida do resto. Um agente que precisa de uma dependência nova pede, não adiciona.",
        example:
          "Arquivos de documentação que só mudam com o orquestrador; ESLint barrando acesso ao banco fora de três pastas; um CLAUDE.md por projeto com as decisões já tomadas, para ninguém repetir a discussão.",
        site: "Eu passei o contexto e o que o site precisava mostrar; um modelo orquestrador (Claude Opus) escreveu a documentação do projeto e dividiu o trabalho: um sistema por frente, cada um numa pasta própria.",
        cast: [0, 4],
      },
      {
        n: "02",
        label: "Execução",
        short: "Frentes em paralelo",
        title: "Cada agente executa uma frente, sem pisar na do outro.",
        text: "As frentes rodam ao mesmo tempo. A documentação do projeto é o que permite juntar o resultado no fim sem reescrever nada.",
        example:
          "Trechos de segurança do Hope SaaS foram feitos por um agente dedicado, identificados como acréscimos no código, enquanto outras frentes seguiam.",
        site: "Agentes (Claude Sonnet) construíram cada sistema do portfólio em paralelo, cada um só dentro da própria pasta.",
        cast: [1],
      },
      {
        n: "03",
        label: "Revisão",
        short: "Olhar independente",
        title: "Quem revisa não é quem escreveu.",
        text: "A revisão independente acha o que o autor não vê. Cada ponto encontrado é tratado ou justificado por escrito.",
        example: "Uma revisão independente do Hope SaaS encontrou 25 pontos; todos foram tratados.",
        site: "Um revisor de outro fornecedor (Gemini) revisou cada entrega antes de ela entrar no site.",
        cast: [2],
      },
      {
        n: "04",
        label: "Verificação",
        short: "Prova, não opinião",
        title: "Funciona quando um teste ou uma conferência diz que funciona.",
        text: "Testes automatizados, conferências contra o projeto Supabase de teste e testes de ponta a ponta com Chrome headless. Produção é só leitura; escrita e migrations só no projeto de teste.",
        example:
          "Mais de 500 testes automatizados; 44 conferências de RLS e 75 de pareamento por perfil; testes de ponta a ponta com 42 e 32 conferências; paridade com o código antigo em ~4.500 SKUs.",
        site: "Cada agente checou tipos e abriu a própria seção no Chrome em 1440 e 390 px de largura, olhando captura de tela e console.",
        cast: [1],
      },
      {
        n: "05",
        label: "Entrega",
        short: "Fechamento",
        title: "Uma última revisão fecha o projeto.",
        text: "Segredos fora do git, nada de commit sem o dono pedir e o estado real descrito no próprio texto: o que roda, o que está em teste, o que não existe.",
        example:
          "Arquivos .env fora do repositório; URL e chave de produção nunca em resposta, log ou documento; o corte da arquitetura inicial escrito com rollback no próprio SQL.",
        site: "Uma revisão final fechou o projeto: texto contra o briefing, conteúdo proibido e consistência entre as seções.",
        cast: [3],
      },
    ],
    cast: [
      { who: "Claude Opus", role: "Orquestrador: documentação do projeto e divisão do trabalho" },
      { who: "Claude Sonnet", role: "Agentes: um sistema por frente, em paralelo" },
      { who: "Gemini", role: "Revisor de outro fornecedor, por entrega" },
      { who: "Gabriel + Claude Fable", role: "Revisão final" },
      { who: "Gabriel", role: "Produto e arquitetura: o problema, as regras de negócio, os critérios de teste e a aprovação de cada entrega" },
    ],
  },

  toolkit: {
    tag: "Ferramentas",
    title: "Minha bancada.",
    lead: "Os agentes com que construo cada sistema, e o modelo que roda em cada um. O T3 Code coordena os outros.",
    listLabel: "Ferramentas de IA que uso",
    items: [
      { sym: "T3", name: "T3 Code", detail: "orquestração" },
      { sym: "Ag", name: "Antigravity", detail: "Neon e Carbon" },
      { sym: "Cx", name: "Codex", detail: "Astra 6.3" },
      { sym: "Cc", name: "Claude Code", detail: "Opus 5.5" },
      { sym: "Gk", name: "Grok Bot", detail: "pesquisa e apoio" },
    ],
  },

  principles: {
    tag: "Princípios",
    title: "Como eu decido.",
    lead: "Regras que aprendi na prática e que se repetem nos cinco projetos. Cada uma traz o projeto de onde saiu.",
    items: [
      {
        n: "01",
        title: "Uma definição por conceito.",
        text: "O ritmo vive em um arquivo. A Previsão replicou a fórmula da Visão Geral em vez de melhorá-la, porque dois números com o mesmo nome destroem a confiança nos dois.",
        origin: ["Hope SaaS", "Motor de previsão"],
      },
      {
        n: "02",
        title: "Duas fontes independentes antes de confiar num número.",
        text: "O capturado contra o total do rodapé; a fila contra o que foi bipado. A pergunta fixa: como eu saberia se este número estivesse errado?",
        origin: ["Motor de previsão", "Coletor de fila"],
      },
      {
        n: "03",
        title: "Falhar visível em vez de silencioso.",
        text: "Raspagem incompleta é gravada como incompleta, sub-aba errada aborta, janela coberta para e registra o motivo, leitura truncada recusa gravar a previsão.",
        origin: ["Coletor de fila"],
      },
      {
        n: "04",
        title: "Segurança no banco, não na tela.",
        text: "MFA obrigatório exigido pela função de permissão, permissões relidas a cada consulta, revogação imediata e auditoria por trigger. A tela só reflete.",
        origin: ["Hope SaaS"],
      },
      {
        n: "05",
        title: "Transição sem parar a operação.",
        text: "Versão com fallback, coletor pareado primeiro, uma bancada por um dia inteiro, corte fora do expediente e rollback escrito no próprio SQL do corte.",
        origin: ["Extensão das bancadas", "Coletor de fila", "Hope SaaS"],
      },
      {
        n: "06",
        title: "Não pintar pessoa de vermelho por algo que não é culpa dela.",
        text: "O produto também é decisão de justiça, não só de código. No painel da liderança, ninguém fica vermelho por desempenho.",
        origin: ["Hope SaaS"],
      },
    ],
  },

  contact: {
    kicker: "Contato",
    title: "Vamos conversar?",
    lead:
      "Se a sua empresa tem processos que travam, dados que ninguém confia ou trabalho manual demais, eu gosto desse tipo de problema. " +
      "O jeito mais rápido de falar comigo é pelo LinkedIn.",
    bentoLabel: "Canais de contato",
    cards: [
      {
        icon: "linkedin",
        handle: "in/gabrielandersonf",
        title: "LinkedIn",
        desc: "Trajetória profissional, experiência e o melhor canal para conversar.",
        badge: "Abrir perfil",
        href: "https://www.linkedin.com/in/gabrielandersonf/",
        ariaLabel: "LinkedIn de Gabriel (abre em nova aba)",
        external: true,
        featured: true,
      },
      {
        icon: "github",
        handle: "@gabenderf",
        title: "GitHub",
        desc: "Código deste portfólio e versões de demonstração de cada sistema.",
        badge: "Ver repositórios",
        href: "https://github.com/gabenderf",
        ariaLabel: "GitHub de Gabriel (abre em nova aba)",
        external: true,
      },
      {
        icon: "x",
        handle: "@gbrandfl",
        title: "X",
        desc: "Posts diários sobre o que estou construindo com IA.",
        badge: "Seguir",
        href: "https://x.com/gbrandfl",
        ariaLabel: "X de Gabriel (abre em nova aba)",
        external: true,
      },
      {
        icon: "file",
        handle: "PDF",
        title: "Currículo",
        desc: "Experiência, formação e ferramentas, em um arquivo para salvar ou imprimir.",
        badge: "Baixar PDF",
        href: "/curriculo-gabriel-anderson-filho.pdf",
        ariaLabel: "Baixar o currículo de Gabriel em PDF",
        external: false,
        download: true,
      },
    ],
    status: {
      title: "Onde cada sistema está hoje",
      items: [
        {
          state: "Em uso na operação",
          tone: "run",
          text: "Quatro dos cinco sistemas estão em produção. O Hope SaaS está no ar desde novembro de 2026, com permissões, MFA e auditoria no banco de produção, e lê as bipagens das bancadas e a fila da Shopee. O coletor cumpriu o papel até 8 de dezembro, quando a fila passou a vir da API oficial da Shopee.",
        },
        {
          state: "Em transição",
          tone: "test",
          text: "As máquinas do galpão estão passando para a credencial própria, pareada pelo painel, uma por vez e sem parar a expedição. O painel antigo segue no ar até o fim da troca.",
        },
        {
          state: "Nesta página",
          tone: "none",
          text: "Tudo roda no seu navegador com dados fictícios. Nenhum dado real da operação aparece aqui.",
        },
      ],
    },
  },

  footer: {
    links: [
      { label: "Sobre", href: "#sobre" },
      { label: "Projetos", href: "#trabalho" },
      { label: "Plataforma", href: "#plataforma" },
      { label: "Como trabalho", href: "#como-trabalho" },
      { label: "Topo", href: "#topo" },
    ],
    name: "Gabriel",
    surname: "Anderson Filho",
    photoAlt: "Foto de Gabriel Anderson Filho",
    credit: "Feito com Claude Code · 2026",
  },
};
