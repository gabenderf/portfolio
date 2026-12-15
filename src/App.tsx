import { startTransition, useEffect, useState, type ComponentType } from "react";
import { Hero } from "./chrome/Hero";
import { IconSprite } from "./chrome/Icons";
import { Nav } from "./chrome/Nav";
import { ToastProvider } from "./chrome/Toast";
import { useSpotlight } from "./chrome/useSpotlight";
import { WaveField } from "./chrome/WaveField";
import { navContent } from "./content/hero";

interface BelowFoldMod {
  BelowFoldMain: ComponentType;
  BelowFoldFooter: ComponentType;
}

export function App() {
  useSpotlight();
  const [below, setBelow] = useState<BelowFoldMod | null>(null);

  useEffect(() => {
    let alive = true;
    // Carrega as seções abaixo da dobra em chunk separado, sem bloquear FCP/LCP nem a primeira hidratação.
    void import("./BelowFold").then((mod) => {
      if (!alive) return;
      startTransition(() => {
        setBelow({ BelowFoldMain: mod.BelowFoldMain, BelowFoldFooter: mod.BelowFoldFooter });
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <ToastProvider>
      <a className="skip" href="#trabalho">
        {navContent.skipLabel}
      </a>
      <WaveField />
      <IconSprite />
      <Nav />
      <main>
        <Hero />
        {below ? <below.BelowFoldMain /> : null}
      </main>
      {below ? <below.BelowFoldFooter /> : null}
    </ToastProvider>
  );
}
