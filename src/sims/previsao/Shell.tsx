import type { ReactNode } from "react";
import { MockShell } from "../mock";
import "../sim.css";
import "./styles.css";

interface Props {
  title: ReactNode;
  controls?: ReactNode;
  children: ReactNode;
}

/** Casca comum das simulações, com corpo rolável. */
export function PvShell({ title, controls, children }: Props) {
  return (
    <MockShell project="previsao" title={title} controls={controls}>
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
