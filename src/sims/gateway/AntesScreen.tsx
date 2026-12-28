import { useEffect, useRef, useState } from "react";
import type { ScreenProps } from "../types";
import "../sim.css";
import "./styles.css";

/* Antes e agora: cada ponto é 1% das bipagens de um dia, na hora em que o pedido foi pago.
   As proporções vêm da medição de 30/11 a 04/12/2026 (72,8% com par na fila raspada, 98,2% na
   fila da API); a posição de cada ponto é ilustrativa. */

type Modo = "antes" | "agora";

const X0 = 112; // 07:40 no eixo
const X1 = 530; // 17:00 no eixo
const T0 = 7 * 60 + 40;
const T1 = 17 * 60;
const x = (min: number) => X0 + ((min - T0) / (T1 - T0)) * (X1 - X0);
const LEITURA_MANHA = 7 * 60 + 50;

interface Ponto {
  cx: number;
  cy: number;
  /** pago depois da leitura da manhã */
  depois: boolean;
  /** TikTok: fora da API da Shopee */
  tiktok: boolean;
}

const LINHAS = [52, 64, 76, 88, 100, 112];

/** 75 pagos até a leitura da manhã (2 deles do TikTok) e 25 ao longo da manhã, pela curva de chegada. */
const PONTOS: Ponto[] = (() => {
  const out: Ponto[] = [];
  for (let k = 0; k < 75; k++) {
    const col = k % 13;
    const row = Math.floor(k / 13);
    out.push({ cx: 10 + col * 7.4, cy: LINHAS[row], depois: false, tiktok: k === 31 || k === 58 });
  }
  const porHora: [number, number][] = [
    [8, 3],
    [9, 5],
    [10, 6],
    [11, 6],
    [12, 5],
  ];
  let n = 0;
  for (const [h, qtd] of porHora) {
    for (let j = 0; j < qtd; j++) {
      const min = h * 60 + Math.round(((j + 0.5) / qtd) * 60);
      out.push({ cx: x(min), cy: LINHAS[(n * 4 + 1) % LINHAS.length], depois: true, tiktok: false });
      n++;
    }
  }
  return out;
})();

const HORAS = [8, 10, 12, 14, 16];

const MODOS: Record<Modo, { botao: string; numero: string; legenda: string; fatos: string[] }> = {
  antes: {
    botao: "Antes · raspador manual",
    numero: "72,8%",
    legenda: "das bipagens tinham o pedido na fila da previsão",
    fatos: [
      "Uma extensão lia as telas do ERP, 20 pedidos por vez, e conferia a leitura contra o total da tela.",
      "Rodava uma vez por manhã, quando alguém apertava o botão, e dependia de janela visível e sessão aberta.",
      "O que era pago depois da leitura, de 530 a 617 pedidos por dia, não entrava na previsão.",
    ],
  },
  agora: {
    botao: "Agora · gateway automático",
    numero: "98,2%",
    legenda: "das bipagens têm o pedido na fila da previsão",
    fatos: [
      "Lê direto da API oficial da Shopee: estado, prazo, itens e rastreio de cada pedido.",
      "Roda sozinho a cada 5 minutos e lê só o que mudou desde a última leitura, em poucos segundos.",
      "Ficam de fora só os pedidos do TikTok, que não passam pela API da Shopee.",
    ],
  },
};

function visto(p: Ponto, modo: Modo) {
  if (p.tiktok) return false;
  return modo === "agora" || !p.depois;
}

export function AntesScreen({ reduceMotion }: ScreenProps) {
  const [modo, setModo] = useState<Modo>("antes");
  const [visivel, setVisivel] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const m = MODOS[modo];
  const vistos = PONTOS.filter((p) => visto(p, modo)).length;

  return (
    <div ref={raiz} className={reduceMotion || !visivel ? "gw gw--cmp gw--parado" : "gw gw--cmp"}>
      <div className="gw__seg" role="radiogroup" aria-label="Fonte da fila">
        {(Object.keys(MODOS) as Modo[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={modo === k} className={modo === k ? "is-on" : undefined} onClick={() => setModo(k)}>
            {MODOS[k].botao}
          </button>
        ))}
      </div>

      <figure className="gw__day">
        <svg
          viewBox="0 8 540 136"
          role="img"
          aria-label={`Um dia de bipagens: ${vistos} de 100 entram na fila da previsão com ${modo === "antes" ? "o raspador manual" : "o gateway"}.`}
        >
          {/* zona dos pedidos pagos até a leitura da manhã */}
          <rect className="gw-day__zone" x="2" y="40" width="100" height="82" rx="3" />
          <text className="gw-day__axis" x="52" y="138" textAnchor="middle">
            pagos até 7h50
          </text>

          {/* eixo do turno */}
          <line className="gw-day__base" x1={X0} y1="122" x2={X1} y2="122" />
          {HORAS.map((h) => (
            <g key={h}>
              <line className="gw-day__hour" x1={x(h * 60)} y1="40" x2={x(h * 60)} y2="122" />
              <text className="gw-day__axis" x={x(h * 60)} y="138" textAnchor="middle">
                {h}h
              </text>
            </g>
          ))}
          <text className="gw-day__axis" x={X1} y="138" textAnchor="end">
            17h
          </text>

          {/* leituras */}
          {modo === "antes" ? (
            <g className="gw-day__read">
              <line x1={x(LEITURA_MANHA)} y1="22" x2={x(LEITURA_MANHA)} y2="122" />
              <text x={x(LEITURA_MANHA) + 6} y="20">
                leitura manual, uma vez por manhã
              </text>
            </g>
          ) : (
            <g className="gw-day__read gw-day__read--auto">
              {Array.from({ length: (T1 - T0) / 5 + 1 }, (_, k) => (
                <line key={k} x1={x(T0 + k * 5)} y1="26" x2={x(T0 + k * 5)} y2="34" />
              ))}
              <text x={X0} y="20">
                leitura automática a cada 5 min
              </text>
              {!reduceMotion && <line className="gw-day__scan" x1={X0} y1="36" x2={X0} y2="122" />}
            </g>
          )}

          {PONTOS.map((p, k) => {
            const v = visto(p, modo);
            return (
              <circle
                key={k}
                className={v ? "gw-day__pt is-visto" : p.tiktok ? "gw-day__pt is-tiktok" : "gw-day__pt"}
                cx={p.cx}
                cy={p.cy}
                r="2.9"
                style={reduceMotion ? undefined : { transitionDelay: `${p.depois ? (p.cx - X0) * 0.9 : 0}ms` }}
              />
            );
          })}
        </svg>
        <figcaption className="gw__legend">
          <span>
            <i className="gw__pt gw__pt--visto"></i> entrou na previsão
          </span>
          <span>
            <i className="gw__pt"></i> ficou de fora
          </span>
          <span>
            <i className="gw__pt gw__pt--tiktok"></i> TikTok
          </span>
          <span className="gw__legend-note">cada ponto é 1% das bipagens do dia</span>
        </figcaption>
      </figure>

      <div className={`gw__result gw__result--${modo}`} aria-live="polite">
        <strong>{m.numero}</strong>
        <span>
          {m.legenda}
          <small>medido de 30/11 a 04/12/2026, os mesmos 5 dias nas duas fontes</small>
        </span>
      </div>

      <ul className="gw__facts">
        {m.fatos.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </div>
  );
}
