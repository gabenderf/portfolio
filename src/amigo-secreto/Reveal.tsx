import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../lib/useReducedMotion";
import type { Draw } from "./codec";
import { EVENTO, SEGREDO } from "./config";
import { Confetti, GiftTag, HintArrow, Lettering } from "./decor";
import { TAPS } from "./paper";
import { PaperStage } from "./PaperStage";
import { buzz, chime, crinkle } from "./sound";

/** Uma frase por estágio; a última aparece enquanto o papel termina de abrir. */
const HINTS = ["toque no papel!", "isso! de novo", "tá abrindo...", "quase lá...", "só mais um!", "lá vai..."];

interface Shot {
  blob: Blob;
  url: string;
}

type SaveMode = "share" | "download";

/** No iPhone/iPad, "Salvar imagem" do menu de compartilhar é o que leva a imagem para a galeria. */
function prefersShareSheet(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function slug(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20_000);
}

export function Reveal({ draw, seed }: { draw: Draw; seed: number }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [opened, setOpened] = useState(false);
  const [shot, setShot] = useState<Shot | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [sheet, setSheet] = useState<SaveMode | null>(null);
  const shotPromise = useRef<Promise<Shot> | null>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  // O nome do arquivo leva quem tirou, nunca quem foi tirado.
  const filename = `amigo-secreto-${slug(draw.giver) || "natal"}.png`;

  const tap = () => {
    if (step >= TAPS) return;
    setStep(step + 1);
    crinkle(1 - (step / TAPS) * 0.6);
    buzz(12);
  };

  const settled = (s: number) => {
    if (s < TAPS || opened) return;
    setOpened(true);
    chime();
    buzz([18, 60, 28]);
  };

  const prepareShot = () => {
    shotPromise.current ??= import("./shareImage").then(({ makeShareImage }) =>
      makeShareImage(draw.giver, draw.receiver, seed).then((blob) => {
        const next = { blob, url: URL.createObjectURL(blob) };
        setShot(next);
        return next;
      }),
    );
    return shotPromise.current;
  };

  // Em tela baixa, a etiqueta e o botão de salvar ficam abaixo da dobra: rola só o necessário
  // para eles aparecerem, sem tirar o papel de vista. Em tela alta, não mexe.
  useEffect(() => {
    if (!opened) return;
    const timer = setTimeout(() => actionsRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" }), 450);
    return () => clearTimeout(timer);
  }, [opened, reduced]);

  // Deixa a imagem pronta logo depois da revelação: no iPhone, o menu de compartilhar só abre
  // se for chamado no mesmo instante do toque no botão.
  useEffect(() => {
    if (!opened) return;
    const timer = setTimeout(() => void prepareShot().catch(() => undefined), 500);
    return () => clearTimeout(timer);
  }, [opened]);

  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot]);

  const deliver = async (current: Shot) => {
    const file = new File([current.blob], filename, { type: "image/png" });
    if (prefersShareSheet() && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
      } catch {
        /* menu fechado ou bloqueado: a janela com a imagem continua oferecendo salvar */
      }
      setSheet("share");
      return;
    }
    downloadBlob(current.blob, filename);
    setSheet("download");
  };

  const save = async () => {
    if (shot) return deliver(shot);
    setPreparing(true);
    try {
      await deliver(await prepareShot());
    } finally {
      setPreparing(false);
    }
  };

  return (
    <>
      <p className="as-eyebrow">
        {EVENTO.nome} · {EVENTO.edicao}
      </p>
      <h1 className="as-hello">
        <Lettering text={`Oi, ${draw.giver}!`} seed={seed} />
      </h1>
      <p className="as-lead" data-opened={opened ? "" : undefined}>
        {opened ? "Você tirou:" : "Esse papelzinho é seu. Toque nele até desamassar e descobrir quem você tirou."}
      </p>

      <PaperStage
        name={draw.receiver}
        seed={seed}
        step={step}
        interactive={!opened && step < TAPS}
        reduced={reduced}
        label={opened ? `Papelzinho aberto: ${draw.receiver}` : `Papelzinho amassado. Toque para desamassar, faltam ${TAPS - step} toques.`}
        onTap={tap}
        onSettled={settled}
      >
        {opened && !reduced ? <Confetti seed={seed} /> : null}
      </PaperStage>

      <div className="as-below">
        {opened ? (
          <div ref={actionsRef} className="as-actions">
            <GiftTag />
            <button type="button" className="as-save" onClick={() => void save()} disabled={preparing}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3.5V15M7 10.5L12 15.5L17 10.5M5 19.5H19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {preparing ? "Preparando..." : "Salvar quem eu tirei"}
            </button>
            <p className="as-secret">{SEGREDO}</p>
          </div>
        ) : (
          <p className="as-hint" aria-hidden="true">
            <HintArrow />
            <span key={step} className="as-hint__text">
              {HINTS[Math.min(step, HINTS.length - 1)]}
            </span>
          </p>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {opened ? `Você tirou ${draw.receiver}.` : ""}
      </p>

      <SaveSheet
        mode={sheet}
        url={shot?.url ?? null}
        alt={`${draw.giver}, você tirou ${draw.receiver}`}
        onClose={() => setSheet(null)}
        onSaveAgain={() => shot && void deliver(shot)}
      />
    </>
  );
}

function SaveSheet({ mode, url, alt, onClose, onSaveAgain }: { mode: SaveMode | null; url: string | null; alt: string; onClose: () => void; onSaveAgain: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = mode !== null && url !== null;
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="as-sheet" aria-labelledby="as-sheet-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="as-sheet__card">
        <h2 id="as-sheet-title" className="as-sheet__title">
          Guarde essa imagem
        </h2>
        <p className="as-sheet__text">
          {mode === "share"
            ? "No menu que abriu, escolha “Salvar imagem” para ela ir para a galeria. Se fechou sem salvar, toque e segure a imagem."
            : "Ela foi baixada para o seu aparelho. Se não encontrar, toque e segure a imagem para salvar."}
        </p>
        {url ? <img className="as-sheet__img" src={url} alt={alt} /> : null}
        <div className="as-sheet__row">
          <button type="button" className="as-btn" onClick={onSaveAgain}>
            Salvar de novo
          </button>
          <button type="button" className="as-btn as-btn--ghost" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </dialog>
  );
}
