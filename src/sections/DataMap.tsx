import { useEffect, useRef, type CSSProperties } from "react";
import { NODES, ROUTES, type NodeId } from "../content/site";
import type { MapEngine } from "../effects/map-engine";
import { useNear } from "../ui/useNear";

const IDS = Object.keys(NODES) as NodeId[];
const endOf = (i: number) => ROUTES[i].path[ROUTES[i].path.length - 1];

/** Mapa das integrações: blocos de vidro ligados por fibra. O motor só carrega e mede quando chega perto da tela. */
export function DataMap({ at, onPick }: { at: number; onPick: (at: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const engine = useRef<MapEngine | null>(null);
  const near = useNear(box, "350px 0px");
  const { path } = ROUTES[at];
  const latestPath = useRef(path);
  latestPath.current = path;

  useEffect(() => {
    if (!near || !box.current) return;
    let dead = false;
    void import("../effects/map-engine").then(({ startMap }) => {
      if (dead || !box.current) return;
      const eng = startMap(box.current);
      engine.current = eng;
      eng?.route(latestPath.current);
    });
    return () => {
      dead = true;
      engine.current?.stop();
      engine.current = null;
    };
  }, [near]);

  useEffect(() => engine.current?.route(path), [path]);

  return (
    <div className="map">
      <ol className="sr">
        {path.map((id) => (
          <li key={id}>
            {NODES[id].title}, {NODES[id].sub}
          </li>
        ))}
      </ol>
      {/* O desenho repete a lista acima; escolher o destino pelo teclado é papel das abas. */}
      <div className="map__box" ref={box} aria-hidden="true">
        {IDS.map((id) => {
          const n = NODES[id];
          const goes = ROUTES.findIndex((_, i) => endOf(i) === id);
          return (
            <div
              key={id}
              className="map__node"
              data-id={id}
              data-col={n.col}
              data-on={path.includes(id) || undefined}
              data-end={endOf(at) === id || undefined}
              data-goes={goes >= 0 || undefined}
              onClick={goes >= 0 ? () => onPick(goes) : undefined}
              style={{ "--col": n.col, "--row": n.row } as CSSProperties}
            >
              <strong>{n.title}</strong>
              <span>{n.sub}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
