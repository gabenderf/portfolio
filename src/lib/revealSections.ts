/**
 * Mantém `content-visibility: auto` nas seções fora da tela para poupar estilo, leiaute e pintura
 * tanto na abertura quanto durante a rolagem. Só libera tudo de uma vez quando a pessoa navega
 * por âncora (clique em link interno ou mudança de hash), para o salto parar na altura exata.
 */
export function revealAllSections() {
  document.documentElement.dataset.inteira = "";
}

export function revealSections() {
  const onClick = (e: MouseEvent) => {
    const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
    if (link && link.getAttribute("href") !== "#topo") revealAllSections();
  };
  const onHash = () => {
    if (location.hash && location.hash !== "#topo") revealAllSections();
  };
  document.addEventListener("click", onClick, true);
  window.addEventListener("hashchange", onHash);
  return () => {
    document.removeEventListener("click", onClick, true);
    window.removeEventListener("hashchange", onHash);
  };
}
