import type { Theme } from "../lib/theme";

/** Capturas do próprio SaaS Hope (dados fictícios), uma por tema. */
const files = import.meta.glob<string>("./telas/**/*.webp", { eager: true, query: "?url", import: "default" });
export const shot = (name: string, theme: Theme) => files[`./telas/${name}-${theme}.webp`];
/** Versão pequena, para a mesa de telas da abertura. */
export const miniShot = (name: string, theme: Theme) => files[`./telas/mini/${name}-${theme}.webp`];

/** A tela que representa cada módulo. */
export const MODULE_SHOT: Record<string, { name: string; alt: string }> = {
  expedicao: { name: "expedicao", alt: "Visão Geral da Expedição: fila de hoje, pedidos separados, ritmo e previsão de término" },
  b2b: { name: "b2b", alt: "Quadro de Pedidos B2B com cartões por etapa e avisos de prazo em risco" },
  producao: { name: "producao", alt: "Painel de Produção com rolos por dia e indicadores de cada setor" },
  etiquetas: { name: "etiquetas", alt: "Etiquetas por nota fiscal, com o formulário preenchido e a pré-visualização" },
  conciliacao: { name: "semana", alt: "Semana fechada da Conciliação Shopee, com entradas, descontos e saques" },
  base: { name: "usuarios", alt: "Usuários e perfis, com os módulos liberados para cada pessoa" },
};
