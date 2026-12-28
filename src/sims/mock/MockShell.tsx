import type { ReactNode } from "react";

interface Props {
  /** id do projeto: vira a classe de escopo `mock--<project>`. */
  project: string;
  /** Título à esquerda da barra superior. */
  title: ReactNode;
  /** Conteúdo à direita da barra superior (dentro de .mock__ctrls). */
  controls?: ReactNode;
  children: ReactNode;
}

/** Casca padrão de uma tela ilustrativa: barra superior e corpo. */
export function MockShell({ project, title, controls, children }: Props) {
  return (
    <div className={`mock mock--${project}`}>
      <div className="mock__main">
        <div className="mock__top">
          <span>{title}</span>
          {controls ? <div className="mock__ctrls">{controls}</div> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
