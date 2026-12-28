import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { MODULES } from "../content/modules";
import { LINKS, nav } from "../content/site";
import { openScreen } from "../demo/store";
import { revealAllSections } from "../lib/revealSections";

interface Item {
  label: string;
  group: string;
  text: string;
  run: () => void;
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const ITEMS: Item[] = [
  ...MODULES.flatMap((m) => m.screens.map((s) => ({ label: s.label, group: m.name, text: s.text, run: () => openScreen(s.path) }))),
  ...nav.map((l) => ({
    label: l.label,
    group: "Nesta página",
    text: "",
    run: () => {
      if (l.href !== "#topo") revealAllSections();
      document.querySelector(l.href)?.scrollIntoView();
    },
  })),
  { label: "LinkedIn", group: "Contato", text: "", run: () => window.open(LINKS.linkedin, "_blank", "noopener") },
  { label: "GitHub", group: "Contato", text: "", run: () => window.open(LINKS.github, "_blank", "noopener") },
];

/** Busca de telas e seções (Ctrl K), como a do próprio SaaS Hope. */
export default function Palette({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);

  const found = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const scored = ITEMS.map((item) => {
      const label = fold(item.label);
      const all = `${label} ${fold(item.group)} ${fold(item.text)}`;
      if (!words.every((w) => all.includes(w))) return null;
      return { item, score: words.length && label.startsWith(words[0]) ? 0 : words.length && label.includes(words[0]) ? 1 : 2 };
    }).filter((x) => x !== null);
    return scored.sort((a, b) => a.score - b.score).map((x) => x.item);
  }, [query]);

  useEffect(() => {
    dialog.current!.showModal();
  }, []);
  useEffect(() => {
    list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const run = (item: Item | undefined) => {
    if (!item) return;
    dialog.current!.close();
    item.run();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      run(found[at]);
    }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step || !found.length) return;
    e.preventDefault();
    setAt((i) => (i + step + found.length) % found.length);
  };

  return (
    <dialog className="palette" ref={dialog} aria-label="Buscar tela ou seção" onClose={onClose} onClick={(e) => e.target === e.currentTarget && dialog.current!.close()}>
      <div className="palette__box">
        <input
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls="achados"
          aria-activedescendant={found.length ? `achado-${at}` : undefined}
          aria-label="Buscar tela ou seção"
          placeholder="Taxas, quadro, devoluções…"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
          onKeyDown={onKey}
        />
        <ul id="achados" role="listbox" ref={list} aria-label="Resultados">
          {found.map((item, i) => (
            <li key={item.group + item.label} id={`achado-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => run(item)}>
              <strong>{item.label}</strong>
              <span>{item.group}</span>
            </li>
          ))}
        </ul>
        {found.length ? null : <p className="palette__none">Nenhuma tela com esse nome. Tente “fila”, “taxa” ou “meta”.</p>}
      </div>
    </dialog>
  );
}
