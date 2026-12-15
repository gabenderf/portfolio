import type { ReactNode } from "react";
import { MockShell } from "../../work/mock";
import "./styles.css";

export type TelaId = "simulador" | "falhas";

const NAV: { id: TelaId; label: string }[] = [
  { id: "simulador", label: "Como o motor funciona" },
  { id: "falhas", label: "Plausível e errado" },
];

interface Props {
  ativa: TelaId;
  go: (id: string) => void;
  title: ReactNode;
  controls?: ReactNode;
  children: ReactNode;
}

/** Casca comum das simulações: navegação entre elas e corpo rolável. */
export function PvShell({ ativa, go, title, controls, children }: Props) {
  return (
    <MockShell
      project="previsao"
      brand="Hope · Previsão"
      onNav={go}
      nav={NAV.map((n) => ({ label: n.label, to: n.id, active: n.id === ativa }))}
      title={title}
      controls={controls}
    >
      <div className="pv-body">{children}</div>
    </MockShell>
  );
}

interface CampoProps {
  label: string;
  valor: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}

/** Slider com rótulo e valor. Sem id: o rótulo envolve o input. */
export function Campo({ label, valor, min, max, step, value, onChange }: CampoProps) {
  return (
    <label className="pv-campo">
      <span className="pv-campo__top">
        <span>{label}</span>
        <b>{valor}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
