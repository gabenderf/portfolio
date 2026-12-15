/* Gateway Shopee (gateway-shopee). O serviço não tem tela própria: as duas telas são ilustrações
   feitas em código para o portfólio (fluxo e rodadas; antes e agora), com dados fictícios. */
import { lazy } from "react";
import type { Project } from "../types";

const FluxoScreen = lazy(() => import("./FluxoScreen").then((m) => ({ default: m.FluxoScreen })));
const AntesScreen = lazy(() => import("./AntesScreen").then((m) => ({ default: m.AntesScreen })));

const project: Project = {
  id: "gateway",
  order: 3,
  layout: "stack",
  kicker: "03 · Integração",
  title: "Gateway Shopee",
  lead: "O serviço que conversa com a Shopee pela API oficial. Lê a fila, a carteira, a renda e as devoluções sozinho, o dia todo, e entrega tudo pronto para o painel.",
  story: {
    before:
      "A fila do dia vinha de um raspador manual: uma extensão que lia a tela do ERP uma vez por manhã, quando alguém apertava o botão. O que chegava depois da leitura ficava de fora da previsão.",
    after:
      "Com o app da Hope aprovado na Shopee, um serviço próprio lê os dados direto da fonte: a fila a cada 5 minutos e o financeiro a cada 30, nas duas lojas, sem ninguém apertar botão.",
    result: "A fila da previsão passou a ter 98,2% dos pedidos bipados, contra 72,8% do raspador, medidos nos mesmos 5 dias.",
  },
  context: [
    "A Shopee tem uma API oficial, a Open Platform, mas o acesso pede um app aprovado, cada chamada assinada com a chave do parceiro e um acesso por loja que vence a cada 4 horas. A Shopee também pode exigir que as chamadas saiam de endereços declarados, por isso o serviço roda num servidor próprio com IP fixo em São Paulo, e não dentro do banco.",
    "O app foi aprovado em 18 de novembro de 2026, e o gateway entrou em produção no mesmo dia, primeiro com a carteira. Depois vieram a renda de cada pedido, as coletas, as devoluções, as taxas e, em 8 de dezembro, a fila da previsão.",
    "Antes disso, a fila vinha de um raspador manual: uma extensão que lia as telas do ERP, 20 pedidos por vez, e conferia a leitura contra o total da tela. Funcionava, mas rodava uma vez por manhã. Nos 5 dias medidos, os pedidos pagos depois dessa leitura, de 530 a 617 por dia, nunca entravam na previsão. O raspador foi desligado na virada, e as conferências que ele fazia passaram para o gateway.",
    "O serviço não tem tela própria: o que ele grava aparece no Hope SaaS, nas abas de Expedição e de Conciliação. As duas telas ao lado são ilustrações feitas em código para o portfólio, com dados fictícios.",
  ],
  concepts: [
    {
      title: "Uma porta só para a Shopee",
      text: "Só o gateway guarda a chave do parceiro e o acesso de cada loja, cifrado no banco. O painel nunca fala com a Shopee: pede ao gateway, que confere no banco a permissão de quem pediu antes de agir.",
    },
    {
      title: "Acesso renovado sozinho",
      text: "O acesso de cada loja vale 4 horas. A cada 10 minutos o gateway renova o que está para vencer, com uma trava para duas renovações nunca correrem juntas, porque o acesso novo invalida o anterior.",
    },
    {
      title: "Grava por funções, não por tabelas",
      text: "O gateway entra no banco com um usuário próprio, que não enxerga as tabelas: só chama funções que validam e gravam. Um dado que chega de novo atualiza a linha, nunca duplica.",
    },
    {
      title: "Conferir antes de trocar a fonte",
      text: "Cada fonte nova foi comparada com a anterior antes de valer: a carteira com o extrato exportado (2.930 lançamentos iguais), a renda com a Minha Renda (600 de 600 pedidos) e a fila com a raspagem, com a previsão gravada à sombra por um dia.",
    },
    {
      title: "Armadilhas registradas",
      text: "O ID de cada lançamento tem 18 dígitos e o JavaScript arredonda; a API mostra dívida como saldo negativo; o endereço global recusa a autorização de loja brasileira. Cada uma está documentada com a correção.",
    },
    {
      title: "Sem dado de comprador",
      text: "Nome do comprador e mensagens nunca saem da conversão: o gateway copia só uma lista fixa de campos de cada pedido.",
    },
  ],
  stack: ["Node.js", "TypeScript", "PostgreSQL", "Fly.io", "Shopee Open Platform"],
  metrics: [
    { label: "Leitura da fila", value: "5 min", sub: "antes, uma vez por manhã" },
    { label: "Bipagens com par na fila", value: "98,2%", sub: "antes, 72,8%" },
  ],
  arch: [
    "O app da Hope foi aprovado na Shopee Open Platform; cada loja autoriza o acesso uma vez, pelo painel.",
    "O gateway assina cada chamada com a chave do parceiro e renova o acesso de cada loja antes de vencer.",
    "A cada 5 minutos, lê os pedidos que mudaram desde a última leitura e roda o motor de previsão.",
    "A cada 30 minutos, lê carteira, renda, coletas, devoluções e taxas das duas lojas.",
    "Grava tudo por funções do banco, com um usuário que não enxerga as tabelas.",
    "Às 8h e às 14h, manda o resumo das devoluções; na segunda de manhã, o relatório da semana.",
    "Quem tem permissão responde à Shopee sobre devoluções pelo painel, e o gateway leva a resposta.",
  ],
  repo: null,
  screens: [
    {
      id: "fluxo",
      label: "Como funciona",
      url: "gateway-shopee / rodadas",
      hint: "Ilustração · cada passo são 5 min",
      Component: FluxoScreen,
    },
    {
      id: "antes",
      label: "Antes e agora",
      url: "gateway-shopee / antes e agora",
      hint: "Ilustração · troque a fonte da fila",
      Component: AntesScreen,
    },
  ],
};

export default project;
