# Gabriel · Portfólio

Site pessoal publicado em **[gabeand.ia.br](https://gabeand.ia.br)**.

Mostra os sistemas que construí para a operação de um e-commerce, com as **telas reais** rodando no navegador em modo demonstração:

- **SaaS Hope**: o centro da página. É o próprio app, compilado em modo demo (dados gerados no navegador, login sem senha, sem banco), em `public/demo/hope`. São cinco módulos sobre uma base comum: Expedição, Pedidos B2B, Produção, Etiquetas e Conciliação Shopee. Um iframe só atende as 34 telas: trocar de tela é trocar de rota, sem recarregar. Na página ele abre nas cores do portfólio (`src/demo/hope-cores.css`); em "Nova aba", nas cores originais.
- **Gateway Shopee**: o serviço que lê a API oficial da Shopee não tem tela, então aparece em duas ilustrações feitas em código.
- **Extensão das bancadas**: o HTML e o CSS reais da extensão de Chrome, com um script de demonstração no lugar do service worker, em `public/demo/ext`.
- **Motor de previsão**: um simulador do término da fila e os erros plausíveis que ele aprendeu a evitar.

Cada tela tem link direto, como `/#demo/conciliacao/semana`, e a busca (Ctrl K) abre qualquer uma.

O código de cada sistema está num repositório de demonstração próprio: [hope-saas-demo](https://github.com/gabenderf/hope-saas-demo), [upseller-extension-demo](https://github.com/gabenderf/upseller-extension-demo) e [previsao-expedicao-demo](https://github.com/gabenderf/previsao-expedicao-demo).

Nenhum dado real da operação aparece e nada aqui fala com um backend.

## Rodar

```bash
npm install
npm run dev       # desenvolvimento
npm run check     # typecheck + build
npm run preview   # serve o build de dist/
```

## Atualizar o demo do Hope SaaS

O demo é gerado a partir do repositório do hope-saas (esperado em `../plataforma-hope/hope-saas`, ou no caminho de `HOPE_SAAS_DIR`):

```bash
npm run build:hope-demo
```

O script força o modo demo, acerta o relógio (fora do expediente, a demonstração mostra o último dia útil às 14h20), zera as variáveis do Supabase, não gera sourcemaps e aborta se encontrar URL de projeto ou JWT no bundle. O resultado em `public/demo/hope` é versionado, porque a Vercel não tem acesso ao repositório do hope-saas.

## Publicação

Vercel, a partir da branch `main`. O `vercel.json` faz o fallback de SPA do demo (`/demo/hope/*`) e o cache dos assets e da fonte. O build pré-renderiza a página, e só a abertura é montada de início (`src/lib/revealSections.ts`), então o texto aparece antes do JavaScript.

## Stack

Vite, React 19 e TypeScript (strict). CSS próprio, sem biblioteca de UI nem de animação. O fundo é um shader WebGL escrito à mão, com folhas claras e fogo nas frestas; os feixes nas bordas dos cards e a luz do mapa de integrações são canvas 2D, desenhados só quando estão à vista. O vidro é CSS (`backdrop-filter` com bordas e reflexos), uma aproximação do material da Apple, com versão sólida para quem pede menos transparência. As animações ligadas à rolagem são CSS puro, e tudo para com a preferência por menos movimento. As fontes são Stack Sans Notch e Stack Sans Text (licença OFL), servidas pelo próprio site.

## Estrutura

| Pasta | O que é |
|---|---|
| `src/content/` | Todo o texto: `modules.ts` (módulos e telas do SaaS Hope) e `site.ts` (o resto) |
| `src/sections/` | Seções da página, na ordem de `src/App.tsx`, o mapa de integrações e a busca |
| `src/demo/` | O SaaS embutido: tela atual, links diretos, moldura e nota fictícia das etiquetas |
| `src/background/` | O fundo de ondas: shader e ligação com o React |
| `src/effects/` | Feixe nas bordas, luz do cursor e luz do mapa |
| `src/styles/` | Cores (`cores.css`), página, vidro, cards e mapa |
| `src/assets/` | Logotipos das ferramentas e capturas do SaaS Hope, uma por tema |
| `src/sims/` | Ilustrações do gateway e do motor de previsão, baixadas só quando chegam perto da tela |
| `src/ui/` | Ícones e peças pequenas |
| `public/demo/` | Builds e páginas de demonstração dos sistemas reais |
| `scripts/` | Geração do demo do SaaS Hope e pré-renderização |
| `design-system1/` | Design system da versão anterior do site, guardado como referência |

Para acrescentar um módulo ou uma tela do SaaS, basta editar `src/content/modules.ts`: menu, busca, links diretos e contagem saem dali.

## Como foi feito

Com agentes de IA orquestrados: eu passei o contexto, um modelo orquestrador escreveu a documentação do projeto, agentes construíram cada parte em paralelo, um revisor de outro fornecedor revisou cada entrega e uma revisão final fechou o projeto. A seção "Como trabalho" do site conta os detalhes.
