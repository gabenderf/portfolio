/**
 * Texto crítico acima da dobra (navegação e herói), separado de site.ts para manter
 * o bundle inicial e o HTML pré-renderizado ultraleves. Reexportado por site.ts.
 */

export interface NavLinkItem {
  label: string;
  href: string;
}

export const navContent = {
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
  ] as NavLinkItem[],
  cta: { label: "Contato", href: "#contato" } as NavLinkItem,
  skipLabel: "Ir para os projetos",
};

export const heroContent = {
  status: "Operações de e-commerce · IA aplicada",
  titleLine1: "Entendo o processo.",
  titleLine2: "Depois, construo a solução.",
  lead:
    "Prazer, meu nome é Gabriel. Coordeno a operação digital de uma distribuidora e desenvolvo, com IA, as ferramentas que a operação usa todo dia: " +
    "painéis, extensões, automações e previsões. Abaixo estão os sistemas que construí para a operação da Hope, com as telas reais rodando no seu navegador.",
  primary: { label: "Ver os projetos", href: "#trabalho" } as NavLinkItem,
  secondary: { label: "Sobre mim", href: "#sobre" } as NavLinkItem,
};
