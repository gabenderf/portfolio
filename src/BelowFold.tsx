import { useEffect } from "react";
import { About } from "./chrome/About";
import { Architecture } from "./chrome/Architecture";
import { Contact } from "./chrome/Contact";
import { HowIWork } from "./chrome/HowIWork";
import { Principles } from "./chrome/Principles";
import { Toolkit } from "./chrome/Toolkit";
import { WorkSection } from "./work/WorkSection";

export function BelowFoldMain() {
  useEffect(() => {
    window.dispatchEvent(new Event("portfolio:content-ready"));
    const hash = window.location.hash.slice(1);
    if (hash && !hash.includes("/")) {
      const target = document.getElementById(hash);
      if (target) target.scrollIntoView();
    }
  }, []);

  return (
    <>
      <About />
      <WorkSection />
      <Architecture />
      <HowIWork />
      <Toolkit />
      <Principles />
    </>
  );
}

export function BelowFoldFooter() {
  return <Contact />;
}
