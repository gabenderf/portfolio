import { lazy, Suspense, useEffect, useState } from "react";
import { Waves } from "./background/Waves";
import { watchBeams } from "./effects/beams";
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

  useEffect(watchBeams, []);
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
