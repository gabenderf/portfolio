import { useEffect, useRef, useState } from "react";
import type { ScreenProps } from "../types";
import "./styles.css";

/* Ilustração do gateway: o fluxo (no mesmo desenho do "Fluxo da plataforma") e um relógio que anda
   5 minutos por passo, acendendo as rodadas que o serviço roda sozinho. Números fictícios. */

type Tone = "white" | "green" | "blue";
const TONE: Record<Tone, string> = { white: "#ffffff", green: "#2fbf71", blue: "#60a5fa" };

type NodeId = "shopee" | "gateway" | "banco" | "saas";
const NODES: Record<NodeId, { tag: string; lines: string[] }> = {
  shopee: { tag: "API OFICIAL", lines: ["Shopee", "duas lojas"] },
  gateway: { tag: "GATEWAY", lines: ["Serviço próprio", "assina as chamadas", "renova os acessos", "roda a previsão"] },
  banco: { tag: "BANCO", lines: ["Supabase", "só por funções"] },
  saas: { tag: "PAINEL", lines: ["Hope SaaS", "telas e alertas"] },
};

interface Box {
  id: NodeId;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: Tone;
  active?: boolean;
}
interface Wire {
  d: string;
  /** volta: ação do painel indo para a Shopee */
  back?: boolean;
  fast?: boolean;
}
interface Layout {
  boxes: Box[];
  wires: Wire[];
  viewBox: string;
  note: { x: number; y: number; lines: string[] };
}

const WIDE: Layout = {
  viewBox: "0 30 560 168",
  boxes: [
    { id: "shopee", x: 0, y: 58, w: 104, h: 64, tone: "white" },
    { id: "gateway", x: 144, y: 36, w: 132, h: 108, tone: "green", active: true },
    { id: "banco", x: 316, y: 58, w: 96, h: 64, tone: "blue" },
    { id: "saas", x: 452, y: 58, w: 108, h: 64, tone: "blue" },
  ],
  wires: [
    { d: "M 104 80 L 144 80" },
    { d: "M 144 100 L 104 100", back: true },
    { d: "M 276 90 L 316 90", fast: true },
    { d: "M 412 90 L 452 90" },
    { d: "M 506 122 C 506 178, 236 178, 236 144", back: true },
  ],
  note: { x: 371, y: 192, lines: ["o painel pede ao gateway: autorizar loja, responder devolução"] },
};

const TALL: Layout = {
  viewBox: "0 0 300 360",
  boxes: [
    { id: "shopee", x: 60, y: 0, w: 180, h: 48, tone: "white" },
    { id: "gateway", x: 40, y: 76, w: 220, h: 92, tone: "green", active: true },
    { id: "banco", x: 60, y: 196, w: 180, h: 48, tone: "blue" },
    { id: "saas", x: 60, y: 272, w: 180, h: 48, tone: "blue" },
  ],
  wires: [
    { d: "M 130 48 L 130 76" },
    { d: "M 170 76 L 170 48", back: true },
    { d: "M 150 168 L 150 196", fast: true },
    { d: "M 150 244 L 150 272" },
    { d: "M 240 296 C 292 296, 292 122, 260 122", back: true },
  ],
  note: { x: 150, y: 342, lines: ["o painel pede ao gateway:", "autorizar loja, responder devolução"] },
};

function Node({ box }: { box: Box }) {
  const node = NODES[box.id];
  const cx = box.w / 2;
  const total = 17 + node.lines.length * 14;
  const top = (box.h - total) / 2 + 11;
  return (
    <g transform={`translate(${box.x}, ${box.y})`}>
      <rect className={box.active ? "arch-node arch-node-active gw-node--live" : "arch-node"} width={box.w} height={box.h} rx="2" />
      <text x={cx} y={top} fill={TONE[box.tone]} fontFamily="var(--font-mono)" fontSize="9.5" textAnchor="middle" letterSpacing="0.06em">
        {node.tag}
      </text>
      {node.lines.map((l, i) => (
        <text
          key={l}
          x={cx}
          y={top + 17 + i * 14}
          fill={i === 0 ? "#ffffff" : "#c9d3e3"}
          fontFamily="var(--font-sans)"
          fontSize="11.5"
          fontWeight={i === 0 ? 500 : 400}
          textAnchor="middle"
        >
          {l}
        </text>
      ))}
    </g>
  );
}

function Flow({ layout, className }: { layout: Layout; className: string }) {
  return (
    <svg
      className={`gw-flow ${className}`}
      viewBox={layout.viewBox}
      role="img"
      aria-label="A Shopee entrega os dados ao gateway, que grava no banco; o painel lê o banco. No sentido contrário, o painel pede ao gateway para autorizar uma loja ou responder uma devolução, e o gateway leva o pedido à Shopee."
    >
      {layout.wires.map((w) => (
        <path key={`w${w.d}`} className="arch-wire" d={w.d} />
      ))}
      <g className="arch-pulse-group">
        {layout.wires
          .filter((w) => !w.back)
          .map((w) => (
            <path key={`p${w.d}`} className={w.fast ? "arch-pulse-wire arch-pulse-wire--fast" : "arch-pulse-wire"} d={w.d} />
          ))}
      </g>
      <g className="gw-pulse-group--back">
        {layout.wires
          .filter((w) => w.back)
          .map((w) => (
            <path key={`p${w.d}`} className="arch-pulse-wire gw-pulse--back" d={w.d} />
          ))}
      </g>
      {layout.boxes.map((b) => (
        <Node key={b.id} box={b} />
      ))}
      <text className="gw-flow__note" x={layout.note.x} y={layout.note.y} textAnchor="middle">
        {layout.note.lines.map((l, k) => (
          <tspan key={l} x={layout.note.x} dy={k === 0 ? 0 : 12}>
            {l}
          </tspan>
        ))}
      </text>
    </svg>
  );
}

/* ---------- Relógio das rodadas ---------- */

const PASSO = 5;
const INICIO = 7 * 60 + 40;
const FIM = 17 * 60;
/** passos de 07:40 a 17:00, mais dois depois do fim, antes de recomeçar */
const PASSOS = (FIM - INICIO) / PASSO + 3;

type RodadaId = "fila" | "financeiro" | "acesso" | "email" | "semana";
const RODADAS: { id: RodadaId; quando: string; oque: string }[] = [
  { id: "fila", quando: "5 min", oque: "fila e previsão" },
  { id: "acesso", quando: "10 min", oque: "acesso das lojas" },
  { id: "financeiro", quando: "30 min", oque: "carteira, renda, devoluções e taxas" },
  { id: "email", quando: "8h e 14h", oque: "resumo de devoluções" },
  { id: "semana", quando: "segunda 6h", oque: "relatório da semana" },
];

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

interface Evento {
  id: string;
  hora: string;
  texto: string;
  tom: "fila" | "fin" | "aviso";
}

/** O que acontece no passo i (07:40 + 5 min × i). Contagens fictícias, mas estáveis. */
function passo(i: number): { minuto: number; ativas: RodadaId[]; eventos: Evento[] } {
  const minuto = INICIO + i * PASSO;
  const hora = hhmm(minuto);
  const ativas: RodadaId[] = [];
  const eventos: Evento[] = [];
  const ev = (texto: string, tom: Evento["tom"]) => eventos.push({ id: `${i}-${eventos.length}`, hora, texto, tom });

  if (minuto > FIM) {
    ativas.push("fila");
    ev("fila: lida; fora do turno, a previsão não é gravada", "fila");
    return { minuto, ativas, eventos };
  }
  ativas.push("fila");
  const mudaram = 4 + ((i * 37) % 19);
  if (i === 0) ev(`fila: ${mudaram} pedidos mudaram · primeira rodada do turno: meta do dia congelada`, "fila");
  else if (minuto === FIM) ev("fila: última rodada do turno · previsão final do dia gravada", "fila");
  else ev(`fila: ${mudaram} pedidos mudaram · previsão atualizada`, "fila");

  if (minuto % 30 === 0) {
    ativas.push("financeiro");
    const lanc = 8 + ((i * 13) % 23);
    ev(`financeiro: ${lanc} lançamentos da carteira e a renda de ${lanc * 3} pedidos`, "fin");
  }
  if (minuto % 10 === 0) {
    ativas.push("acesso");
    if (minuto === 11 * 60 + 10 || minuto === 15 * 60 + 10) ev("acesso: loja renovada antes de vencer", "aviso");
  }
  if (minuto === 8 * 60 || minuto === 14 * 60) {
    ativas.push("email");
    ev("e-mail: resumo das devoluções enviado", "aviso");
  }
  return { minuto, ativas, eventos };
}

/** Os últimos eventos até o passo i (mais novo primeiro). */
function historico(i: number, n: number): Evento[] {
  const out: Evento[] = [];
  for (let k = i; k >= 0 && out.length < n; k--) {
    const evs = passo(k).eventos;
    for (let j = evs.length - 1; j >= 0 && out.length < n; j--) out.push(evs[j]);
  }
  return out;
}

const TICK_MS = 1400;

export function FluxoScreen({ reduceMotion, inVisor }: ScreenProps) {
  const [i, setI] = useState(0);
  const [rodando, setRodando] = useState(!reduceMotion);
  const [visivel, setVisivel] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion || !rodando || !visivel) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % PASSOS), TICK_MS);
    return () => window.clearInterval(t);
  }, [reduceMotion, rodando, visivel]);

  const atual = passo(i);
  const eventos = historico(i, inVisor ? 5 : 3);
  const noTurno = atual.minuto <= FIM;

  return (
    <div className={rodando && visivel && !reduceMotion ? "gw" : "gw gw--parado"} ref={raiz}>
      <div className="gw__head">
        <div className="gw__clock">
          <span className="gw__label">Relógio da ilustração</span>
          <strong aria-live="off">{hhmm(atual.minuto)}</strong>
          <span className={noTurno ? "gw__turno" : "gw__turno gw__turno--fora"}>{noTurno ? "no turno" : "fora do turno"}</span>
        </div>
        {reduceMotion ? (
          <button type="button" className="gw__btn" onClick={() => setI((x) => (x + 1) % PASSOS)}>
            Avançar 5 min
          </button>
        ) : (
          <button type="button" className="gw__btn" aria-pressed={!rodando} onClick={() => setRodando((r) => !r)}>
            {rodando ? "Pausar" : "Continuar"}
          </button>
        )}
      </div>

      <div className="gw__diagram">
        <Flow layout={WIDE} className="gw-flow--wide" />
        <Flow layout={TALL} className="gw-flow--tall" />
        <div className="gw__legend" aria-hidden="true">
          <span>
            <i className="gw__dot gw__dot--in"></i> dados chegando
          </span>
          <span>
            <i className="gw__dot gw__dot--back"></i> pedidos do painel
          </span>
        </div>
      </div>

      <div className="gw__cols">
        <ul className="gw__rounds" aria-label="Rodadas do gateway, que acendem quando rodam">
          {RODADAS.map((r) => (
            <li key={r.id} className={atual.ativas.includes(r.id) ? "is-on" : undefined}>
              <span className="gw__when">{r.quando}</span> {r.oque}
            </li>
          ))}
        </ul>
        <ol className={inVisor ? "gw__log gw__log--5" : "gw__log"} aria-label="Últimos eventos">
          {eventos.map((e) => (
            <li key={e.id} className={`gw__ev gw__ev--${e.tom}`}>
              <span className="gw__ev-h">{e.hora}</span>
              <span>{e.texto}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
