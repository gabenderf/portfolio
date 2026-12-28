/**
 * Na chegada o navegador monta só a abertura (site.css deixa as outras seções para depois), e o texto aparece bem antes
 * em celular lento. Em seguida cada seção é montada num momento livre, da primeira para a última.
 * Se a pessoa tocar, clicar ou teclar antes do fim, tudo entra de uma vez: âncoras e rolagem precisam das alturas reais.
 */
export function revealSections() {
  const waiting = [...document.querySelectorAll<HTMLElement>("main > section:not(.hero), .contact")];
  const show = (el?: HTMLElement) => el?.style.setProperty("content-visibility", "visible");
  const all = () => {
    waiting.splice(0).forEach(show);
    for (const type of ["pointerdown", "keydown"]) removeEventListener(type, all, true);
  };
  for (const type of ["pointerdown", "keydown"]) addEventListener(type, all, true);

  // O Safari não tem requestIdleCallback.
  const idle = (run: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 150 }) : setTimeout(run, 60));
  const next = () => {
    if (!waiting.length) return all();
    show(waiting.shift());
    idle(next);
  };
  idle(next);
}
