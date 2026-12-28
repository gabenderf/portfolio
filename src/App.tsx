import { lazy, Suspense, useEffect, useState } from "react";
import { Waves } from "./background/Waves";
import { revealSections } from "./lib/revealSections";
import { toggleTheme, useTheme } from "./lib/theme";
import { About } from "./sections/About";
import { Contact } from "./sections/Contact";
import { Hero } from "./sections/Hero";
import { Integrations } from "./sections/Integrations";
import { Modules } from "./sections/Modules";
import { Nav } from "./sections/Nav";
import { SaasHope } from "./sections/SaasHope";
import { Work } from "./sections/Work";

const Palette = lazy(() => import("./sections/Palette"));

function ThemeButton() {
  const dark = useTheme() === "dark";
  return (
    <button type="button" className="nav__theme" onClick={(e) => toggleTheme(e.currentTarget)} title={dark ? "Usar tema claro" : "Usar tema escuro"}>
      <i aria-hidden="true" />
      <span className="sr">{dark ? "Usar tema claro" : "Usar tema escuro"}</span>
    </button>
  );
}

export function App() {
  const [searching, setSearching] = useState(false);

  // Nenhum card com feixe aparece na abertura: o motor só carrega em momento livre ou na primeira rolagem.
  useEffect(() => {
    let dead = false;
    let stop: (() => void) | undefined;
    let started = false;
    let timer = 0;

    const boot = () => {
      if (started || dead) return;
      started = true;
      window.removeEventListener("scroll", boot);
      if (timer) clearTimeout(timer);
      void import("./effects/beams").then(({ watchBeams }) => {
        if (!dead) stop = watchBeams();
      });
    };

    window.addEventListener("scroll", boot, { passive: true, once: true });
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(boot, { timeout: 600 });
      return () => {
        dead = true;
        window.cancelIdleCallback(id);
        window.removeEventListener("scroll", boot);
        stop?.();
      };
    }
    timer = globalThis.setTimeout(boot, 250) as unknown as number;
    return () => {
      dead = true;
      clearTimeout(timer);
      window.removeEventListener("scroll", boot);
      stop?.();
    };
  }, []);

  useEffect(revealSections, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setSearching(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Waves />
      <a className="skip" href="#saas-hope">
        Ir para o SaaS Hope
      </a>
      <Nav onSearch={() => setSearching(true)}>
        <ThemeButton />
      </Nav>
      <main>
        <Hero />
        <SaasHope />
        <Modules />
        <Integrations />
        <Work />
        <About />
      </main>
      <Contact />
      {searching ? (
        <Suspense fallback={null}>
          <Palette onClose={() => setSearching(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
