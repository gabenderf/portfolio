# Gabriel · Portfólio

Site pessoal publicado em **[gabeand.ia.br](https://gabeand.ia.br)**.

Mostra os sistemas que construí para a operação de um e-commerce (Plataforma Hope), com as **telas reais** rodando no navegador em modo demonstração:

- **Hope SaaS**: a plataforma de gestão (Expedição, Conciliação Shopee e Etiquetas). É o próprio app, compilado em modo demo (dados gerados no navegador, login sem senha, sem banco), em `public/demo/hope`. O portfólio entra como administrador, o único perfil do demo com os três módulos.
- **Extensão das bancadas**: o HTML e o CSS reais da extensão de Chrome, com um script de demonstração no lugar do service worker, em `public/demo/ext`.
- **Gateway Shopee**: o serviço que lê a API oficial da Shopee não tem tela, então o card traz duas ilustrações feitas em código (o fluxo com as rodadas e o antes e agora do raspador manual).
- **Motor de previsão**: as abas Previsão e Planejamento do Hope SaaS, que rodam o motor, e duas simulações que explicam a lógica.
- **Gerador de etiquetas B2B**: o módulo Etiquetas do Hope SaaS, aberto com uma nota fictícia já preenchida.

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

O script força o modo demo, zera as variáveis do Supabase, não gera sourcemaps e aborta se encontrar URL de projeto ou JWT no bundle. O resultado em `public/demo/hope` é versionado, porque a Vercel não tem acesso ao repositório do hope-saas.

## Publicação

Vercel, a partir da branch `main`. O `vercel.json` faz o fallback de SPA do demo (`/demo/hope/*`) e o cache dos assets.

## Stack

Vite, React 19 e TypeScript (strict). CSS próprio, com os tokens do design system em `design-system1/`. Sem biblioteca de UI.

## Estrutura

| Pasta | O que é |
|---|---|
| `src/chrome/` | Seções da página: nav, hero, sobre, plataforma, como trabalho, ferramentas, princípios e contato |
| `src/content/site.ts` | Todo o texto das seções |
| `src/work/` | Cards, abas, moldura, visor e `LiveDemo` (iframe que encaixa as telas reais na moldura) |
| `src/projects/<id>/` | Um projeto por pasta: textos, telas e, quando há, a simulação |
| `src/assets/tools/` | Logotipos das ferramentas da seção Minha bancada |
| `public/demo/` | Builds e páginas de demonstração dos sistemas reais |
| `scripts/` | Geração do demo do Hope SaaS |
| `design-system1/` | Design system de referência (especificação e tokens) |

## Como foi feito

Com agentes de IA orquestrados: eu passei o contexto, um modelo orquestrador escreveu a documentação do projeto, agentes construíram cada parte em paralelo, um revisor de outro fornecedor revisou cada entrega e uma revisão final fechou o projeto. A seção "Como trabalho" do site conta os detalhes.
