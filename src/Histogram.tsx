import { useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  api,
  day,
  formatDate,
  type Booking,
  type Vehicle,
  type Client,
} from "./api";
import { Modal } from "./ui";
import { Table } from "./Table";
const periods = ["Aujourd’hui", "7 jours", "Le mois"] as const;
const shifted = (date: string, delta: number) =>
  new Date(Date.parse(date) + delta * 86400000).toISOString().slice(0, 10);
const statuses: Record<string, string> = {
  EN_ATTENTE: "En attente",
  CONFIRMER: "Confirmée",
  ANNULER: "Annulée",
  TERMINER: "Terminée",
  TERMINEE: "Terminée",
};
export function BookingTable({ items }: { items: Booking[] }) {
  const clients = useQuery({
    queryKey: ["clients"],
    queryFn: () =>
      api<Pick<Client, "nom" | "prenom" | "idClient">[]>("clients"),
  });
  const vehicles = useQuery({
    queryKey: ["vehicules"],
    queryFn: () => api<Vehicle[]>("vehicules"),
  });
  const names = new Map(
    clients.data?.map((c) => [c.idClient, c.prenom + " " + c.nom]),
  );
  const models = new Map(
    vehicles.data?.map((v) => [v.idVehicule, v.marque + " " + v.modele]),
  );
  const rows = items.map((b) => [
    "#" + b.idReservation,
    formatDate(b.dateDebut),
    formatDate(b.dateFin),
    <span
      className={
        "badge " +
        (b.statut === "EN_ATTENTE"
          ? ""
          : b.statut === "ANNULER"
            ? "cancel"
            : "valid")
      }
    >
      {statuses[b.statut] || b.statut}
    </span>,
    [names.get(b.idClient), "#" + b.idClient].filter(Boolean).join(" · "),
    [models.get(b.idVehicule), "#" + b.idVehicule].filter(Boolean).join(" · "),
    b.idContrat,
  ]);
  return <Table head={bookingHead} rows={rows} />;
}
const bookingHead = [
  "Réservation",
  "Début",
  "Fin",
  "Statut",
  "Client",
  "Véhicule",
  "Contrat",
];
export function Histogram({ items }: { items: Booking[] }) {
  const [period, setPeriod] = useState(1);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number>();
  const today = day();
  const month = new Date(today);
  month.setUTCDate(1);
  month.setUTCMonth(month.getUTCMonth() + offset);
  const first = month.toISOString().slice(0, 10);
  const length =
    period === 2
      ? new Date(
          Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0),
        ).getUTCDate()
      : 7;
  const start = period === 2 ? first : shifted(today, offset * 7 - 6);
  const labels = ["En attente", "Confirmée", "Terminée", "Annulée"];
  const bars =
    period === 0
      ? labels.map((label) => ({
          label,
          full: label,
          rows: items.filter(
            (b) => b.dateDebut === today && statuses[b.statut] === label,
          ),
        }))
      : Array.from({ length }, (_, i) => {
          const date = shifted(start, i);
          return {
            label:
              period === 2
                ? date.slice(-2)
                : new Date(date).toLocaleDateString("fr-FR", {
                    weekday: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  }),
            full: formatDate(date),
            rows: items.filter((b) => b.dateDebut === date),
          };
        });
  const max = Math.max(1, ...bars.map((b) => b.rows.length));
  const total = bars.reduce((n, b) => n + b.rows.length, 0);
  const focus = selected !== undefined ? bars[selected] : undefined;
  function change(i: number) {
    setPeriod(i);
    setOffset(0);
  }
  return (
    <article className="histogram">
      <div className="row">
        <div>
          <h3>Réservations par {period === 0 ? "statut" : "jour"}</h3>
          <p>Selon la date de départ · annulations incluses</p>
        </div>
        <div className="periods">
          {periods.map((label, i) => (
            <button
              key={label}
              aria-pressed={period === i}
              onClick={() => change(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="row timeline">
        <strong>
          {total} réservation{total === 1 ? "" : "s"}
        </strong>
        <div className="actions">
          {period > 0 && (
            <button
              aria-label="Période précédente"
              onClick={() => setOffset(offset - 1)}
            >
              <ChevronLeft />
            </button>
          )}
          {period === 0
            ? formatDate(today)
            : period === 1
              ? formatDate(start) + " – " + formatDate(shifted(start, 6))
              : month.toLocaleDateString("fr-FR", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}
          {period > 0 && (
            <button
              aria-label="Période suivante"
              onClick={() => setOffset(offset + 1)}
            >
              <ChevronRight />
            </button>
          )}
        </div>
      </div>
      <div className="plotScroll">
        <div className={"plot p" + period} key={period + ":" + offset}>
          {bars.map(({ label, full, rows }, i) => (
            <button
              key={full}
              onClick={() => setSelected(i)}
              title={full + " · " + rows.length}
              aria-label={full + " · " + rows.length + " réservations"}
            >
              <div>
                <motion.div
                  className="column"
                  initial={{ height: 0 }}
                  animate={{ height: (rows.length / max) * 90 + "%" }}
                  transition={{ duration: 0.44, delay: i * 0.012 }}
                >
                  <b>{rows.length}</b>
                </motion.div>
              </div>
              <small>{label}</small>
            </button>
          ))}
        </div>
      </div>
      {focus && (
        <Modal
          title={focus.full + " · " + focus.rows.length}
          close={() => setSelected(undefined)}
        >
          <BookingTable items={focus.rows} />
        </Modal>
      )}
    </article>
  );
}
