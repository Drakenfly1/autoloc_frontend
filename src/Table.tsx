import { useState, type ReactNode } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { Modal } from "./ui";

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  const [page, setPage] = useState(0);
  const [detail, select] = useState<ReactNode[]>();
  const count = Math.ceil(rows.length / 12);
  const index = Math.min(page, count - 1);
  if (!rows.length) return <p>Aucun résultat.</p>;
  return (
    <>
      <div className="table">
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h}>{h}</th>
              ))}
              <th aria-label="Détails" />
            </tr>
          </thead>
          <tbody>
            {rows.slice(index * 12, index * 12 + 12).map((row, i) => (
              <tr
                key={i}
                onClick={(e) => {
                  if (!(e.target as Element).closest("button,a")) select(row);
                }}
              >
                {row.map((v, k) => (
                  <td key={k}>{v ?? "—"}</td>
                ))}
                <td>
                  <button
                    aria-label={"Détails · " + head[0] + " " + row[0]}
                    onClick={() => select(row)}
                  >
                    <ChevronRight />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {count > 1 && (
        <div className="row paginate">
          <span>
            {index * 12 + 1} – {Math.min(rows.length, index * 12 + 12)} sur{" "}
            {rows.length}
          </span>
          <div className="actions">
            <button
              className="circle"
              aria-label="Page précédente"
              disabled={!index}
              onClick={() => setPage(index - 1)}
            >
              <ChevronLeft />
            </button>
            {index + 1} / {count}
            <button
              className="circle"
              aria-label="Page suivante"
              disabled={index === count - 1}
              onClick={() => setPage(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
      {detail && (
        <Modal
          title={
            head[0] === "Horodatage local"
              ? "Activité"
              : head[0] === "Heure locale"
                ? "Test de connexion"
                : "Détails · " + head[0].toLowerCase()
          }
          close={() => select(undefined)}
        >
          <dl className="details">
            {head.map(
              (name, i) =>
                name !== "Actions" && (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{detail[i] ?? "Non renseigné"}</dd>
                  </div>
                ),
            )}
          </dl>
          <button className="dark" onClick={() => select(undefined)}>
            Fermer la fiche
          </button>
        </Modal>
      )}
    </>
  );
}
