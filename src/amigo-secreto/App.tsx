import { useEffect, useState } from "react";
import { decodeDraw, type Draw } from "./codec";
import { DEMO, EVENTO } from "./config";
import { Lettering, Lights } from "./decor";
import { PaperStage } from "./PaperStage";
import { seedFrom } from "./random";
import { Reveal } from "./Reveal";

type Route = { kind: "draw"; draw: Draw; seed: number; key: string } | { kind: "empty" } | { kind: "broken" };

function readRoute(): Route {
  let hash = location.hash.slice(1);
  try {
    hash = decodeURIComponent(hash);
  } catch {
    /* fica como veio */
  }
  // apps de conversa às vezes grudam pontuação no fim do link
  hash = hash.trim().replace(/[^A-Za-z0-9_-]+$/, "");
  if (!hash) return { kind: "empty" };
  if (hash.toLowerCase() === "demo") return { kind: "draw", draw: DEMO, seed: seedFrom("demo"), key: "demo" };
  const draw = decodeDraw(hash);
  return draw ? { kind: "draw", draw, seed: seedFrom(hash), key: hash } : { kind: "broken" };
}

export function App() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <>
      <Lights />
      <main className="as-main">
        {route.kind === "draw" ? <Reveal key={route.key} draw={route.draw} seed={route.seed} /> : <Notice kind={route.kind} />}
      </main>
    </>
  );
}

function Notice({ kind }: { kind: "empty" | "broken" }) {
  return (
    <>
      <p className="as-eyebrow">
        {EVENTO.nome} · {EVENTO.edicao}
      </p>
      <h1 className="as-hello">
        <Lettering text={kind === "empty" ? "Amigo secreto" : "Link incompleto"} seed={seedFrom(kind)} />
      </h1>
      <p className="as-lead">
        {kind === "empty"
          ? "Cada participante recebe um link só seu. Abra o link que chegou para você para ver quem você tirou."
          : `Parte do endereço ficou para trás. Toque de novo no link, direto na conversa em que ele chegou. Se continuar assim, peça o link de novo ao ${EVENTO.organizador}.`}
      </p>
      <PaperStage name="" seed={seedFrom("papelzinho")} step={0} interactive={false} reduced label="Papelzinho amassado" />
    </>
  );
}
