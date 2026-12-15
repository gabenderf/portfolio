import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { site } from "../content/site";
import { projects as registered } from "../projects";
import { Reveal } from "../chrome/useReveal";
import { ProjectCard } from "./ProjectCard";
import { groupProjects, isDeepLink, normalizeProjects, parseHash, type VisorTarget } from "./projects";
import { withViewTransition } from "./viewTransition";

let visorPromise: Promise<typeof import("./Visor")> | null = null;
function preloadVisor() {
  return (visorPromise ??= import("./Visor"));
}
const LazyVisor = lazy(() => preloadVisor().then((m) => ({ default: m.Visor })));

export function WorkSection() {
  const { work } = site;
  const list = useMemo(() => normalizeProjects(registered), []);
  const groups = useMemo(() => groupProjects(list), [list]);

  // Estado inicial sempre null para bater 100% com o HTML pré-renderizado; deep link abre no mount.
  const [visor, setVisor] = useState<VisorTarget | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const lastProject = useRef<string | null>(null);
  if (visor) lastProject.current = visor.projectId;
  const project = visor ? (list.find((p) => p.id === visor.projectId) ?? null) : null;

  // Deep link inicial (#<projeto>/<tela>) após a hidratação.
  useEffect(() => {
    const initial = parseHash(list);
    if (initial) {
      void preloadVisor();
      setVisor(initial);
    }
  }, [list]);

  // Hash acompanha o visor (replaceState: não polui o histórico) + pausa o canvas de ondas atrás do modal.
  useEffect(() => {
    if (visor) window.history.replaceState(null, "", `#${visor.projectId}/${visor.screenId}`);
    window.dispatchEvent(new CustomEvent("portfolio:visor", { detail: { open: visor !== null } }));
  }, [visor]);

  // Navegação manual pelo hash (digitar, voltar/avançar).
  useEffect(() => {
    const onHash = () => {
      const t = parseHash(list);
      if (t) {
        void preloadVisor();
        setVisor((prev) => (prev && prev.projectId === t.projectId && prev.screenId === t.screenId ? prev : t));
      } else setVisor(null);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [list]);

  const openVisor = useCallback(
    (projectId: string, screenId: string, el: HTMLElement) => {
      opener.current = el;
      lastProject.current = projectId;
      const target = { projectId, screenId };
      const src = el.closest("article")?.querySelector<HTMLElement>(".frame");
      const run = () => {
        withViewTransition(() => setVisor(target), {
          before: [[src, "shot"]],
          clearBeforeUpdate: [src],
          after: () => [[document.getElementById("visor-frame"), "shot"]],
        });
      };
      void preloadVisor().then(run);
    },
    [],
  );

  const onScreenChange = useCallback((screenId: string) => {
    setVisor((v) => (v ? { ...v, screenId } : v));
  }, []);

  const onClosed = useCallback(() => {
    setVisor(null);
    if (isDeepLink()) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    // foco volta ao botão "Inspecionar tela" que abriu (ou ao do projeto, em deep link)
    const el = opener.current ?? document.querySelector<HTMLElement>(`[data-open-for="${lastProject.current}"]`);
    opener.current = null;
    if (el && el.isConnected) el.focus();
  }, []);

  return (
    <>
      <section className="band work" id="trabalho" onPointerEnter={preloadVisor}>
        <div className="page-pad">
          <div className="container">
            <header className="band-head">
              <Reveal>
                <span className="tag tag--gray">{work.tag}</span>
                <h2 className="t-h2" style={{ marginTop: "0.8rem" }}>
                  {work.title}
                </h2>
              </Reveal>
              <Reveal as="p" className="text-muted" index={1}>
                {work.lead}
              </Reveal>
            </header>

            <div className="work-list" id="work-list">
              {groups.map((g) =>
                g.length === 2 ? (
                  <div className="project-pair" key={g[0].id}>
                    <ProjectCard project={g[0]} stackIndex={0} onOpen={openVisor} />
                    <ProjectCard project={g[1]} stackIndex={1} onOpen={openVisor} />
                  </div>
                ) : (
                  <ProjectCard key={g[0].id} project={g[0]} stackIndex={0} onOpen={openVisor} />
                ),
              )}
            </div>
          </div>
        </div>
      </section>
      {visor ? (
        <Suspense fallback={null}>
          <LazyVisor project={project} screenId={visor.screenId} onScreenChange={onScreenChange} onClosed={onClosed} />
        </Suspense>
      ) : null}
    </>
  );
}
