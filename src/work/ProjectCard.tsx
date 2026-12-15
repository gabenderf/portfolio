import { useRef, useState } from "react";
import type { Project } from "../projects/types";
import { Btn } from "../chrome/Btn";
import { Reveal } from "../chrome/useReveal";
import { Frame } from "./Frame";
import { Metrics, Stack } from "./ProjectParts";
import { ScreenHost } from "./ScreenHost";
import { ScreenTabs, tabId } from "./ScreenTabs";
import { useScreenSwitch } from "./useScreenSwitch";

interface Props {
  project: Project;
  /** posição dentro de um par "stack" (escalonamento do reveal). */
  stackIndex: number;
  onOpen: (projectId: string, screenId: string, opener: HTMLElement) => void;
}

export function ProjectCard({ project, stackIndex, onOpen }: Props) {
  const [screenId, setScreenId] = useState(project.screens[0].id);
  const screen = project.screens.find((s) => s.id === screenId) ?? project.screens[0];
  const { viewRef, select } = useScreenSwitch(screen.id, setScreenId);
  const viewId = `view-${project.id}`;
  const stageRef = useRef<HTMLDivElement>(null);

  /* Área clicada na faixa de módulos: troca a aba e traz a demonstração para a tela, se estiver fora dela. */
  const openArea = (id: string) => {
    select(id);
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  };

  return (
    <Reveal
      as="article"
      className={project.layout === "stack" ? "project project--stack spotlight" : "project spotlight"}
      index={stackIndex}
      data-project={project.id}
      data-screen={screen.id}
    >
      <div className="project__copy">
        <p className="project__kicker t-label text-accent">{project.kicker}</p>
        <h3 className="project__title t-h3">{project.title}</h3>
        <p className="project__lead">{project.lead}</p>
        {project.story ? (
          <dl className="project-story">
            <div>
              <dt className="t-label text-faint">Antes</dt>
              <dd>{project.story.before}</dd>
            </div>
            <div>
              <dt className="t-label text-faint">Depois</dt>
              <dd>{project.story.after}</dd>
            </div>
            <div className="project-story__result">
              <dt className="t-label text-accent">Resultado</dt>
              <dd>{project.story.result}</dd>
            </div>
          </dl>
        ) : null}
        <Stack items={project.stack} />
        <Metrics items={project.metrics} />
        <div className="project__actions cluster">
          <Btn
            variant="white"
            icon="arrow"
            magnetic
            data-open-for={project.id}
            onClick={(el) => onOpen(project.id, screen.id, el)}
          >
            Ampliar e ver detalhes
          </Btn>
          {project.demoUrl ? (
            <Btn variant="ghost" icon="arrow" magnetic href={project.demoUrl} external>
              Abrir em tela cheia
            </Btn>
          ) : null}
          {project.repo ? (
            <Btn variant="ghost" icon="github" magnetic href={project.repo} external>
              Repositório
            </Btn>
          ) : null}
        </div>
      </div>
      <div className="project__stage" ref={stageRef}>
        <ScreenTabs
          screens={project.screens}
          activeId={screen.id}
          onSelect={select}
          label={`Telas de ${project.title}`}
          idPrefix={project.id}
          panelId={viewId}
        />
        <Frame
          url={screen.url || `${project.id}.app/${screen.id}`}
          hint={screen.hint}
          viewId={viewId}
          labelledBy={tabId(project.id, screen.id)}
          viewRef={viewRef}
        >
          <ScreenHost project={project} screen={screen} inVisor={false} go={select} />
        </Frame>
      </div>
      {project.modules ? (
        <div className="project-modules">
          <p className="project-modules__head">
            <span className="t-label text-accent">Módulos</span>
            <span className="project-modules__legend">
              <span className="project-modules__dot" aria-hidden="true" /> abre na demonstração
            </span>
          </p>
          <ul className="project-modules__list">
            {project.modules.map((m) => (
              <li key={m.name} className="project-module">
                <strong className="project-module__name">{m.name}</strong>
                <p className="project-module__text">{m.text}</p>
                <ul className="project-module__areas" aria-label={`Telas de ${m.name}`}>
                  {m.areas.map((a) => (
                    <li key={a.label}>
                      {a.screen ? (
                        <button
                          type="button"
                          className="area area--live"
                          aria-pressed={screen.id === a.screen}
                          onClick={() => openArea(a.screen!)}
                        >
                          <span className="project-modules__dot" aria-hidden="true" />
                          {a.label}
                        </button>
                      ) : (
                        <span className="area">{a.label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {project.modulesNote ? <p className="project-modules__note">{project.modulesNote}</p> : null}
        </div>
      ) : null}
    </Reveal>
  );
}
