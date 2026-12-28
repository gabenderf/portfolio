/** Decisões de engenharia, recolhidas: quem quer o detalhe abre. */
export function Decisions({ items }: { items: { title: string; text: string }[] }) {
  return (
    <details className="decisions">
      <summary>Decisões de engenharia</summary>
      <dl>
        {items.map((d) => (
          <div key={d.title}>
            <dt>{d.title}</dt>
            <dd>{d.text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
