/**
 * Dados do evento. A lista de participantes NÃO fica aqui: o repositório é público, então ela
 * mora em `sorteio/participantes.txt` (ignorado pelo git) e só o script de sorteio lê.
 * Importado também pelo script (Node, sem build): só `export const`.
 */

export const EVENTO = {
  nome: "Amigo secreto",
  edicao: "Natal 2026",
  /** Quem manda os links: aparece quando um link chega quebrado. */
  organizador: "Gabriel",
};

/**
 * O combinado da troca. Aparece na etiqueta embaixo do papel aberto, na imagem salva e na
 * mensagem de cada link.
 */
export const COMBINADO = [
  { icone: "presente", emoji: "🎁", rotulo: "Presente de até", valor: "R$ 20,00" },
  { icone: "calendario", emoji: "📅", rotulo: "Revelação dia", valor: "24/12" },
] as const;

/** Rodapé da página aberta e da imagem salva. */
export const SEGREDO = "Shhh! É segredo até a revelação.";

/** Endereço publicado da página. Os links ficam `${PAGINA_URL}#<token>`. */
export const PAGINA_URL = "https://gabeand.ia.br/amigo-secreto/";

/** Link de teste (`#demo`): mostra a experiência inteira sem revelar ninguém do sorteio. */
export const DEMO = { giver: "Rodolfo", receiver: "Papai Noel" };
