import { Link } from "react-router-dom";
import { Table } from "./Table";
import { Histogram, BookingTable } from "./Histogram";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  LayoutDashboard,
  CalendarRange,
  FileText,
  Wallet,
  Building2,
  History,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  ChartColumn,
  Search,
  FilePlus2,
  Activity,
  BookOpen,
  CarFront,
  Users,
  UserRound,
  Wrench,
  Package,
} from "lucide-react";
import { motion } from "motion/react";
import {
  api,
  money,
  formatDate,
  day,
  log,
  read,
  type Entry,
  type Revenue,
  type Client,
  type Contract,
  type Payment,
  type Booking,
} from "./api";
import { Logo, Spinner, Esprit, Modal } from "./ui";
import "./dashboard.css";
import { useHealth, Indicator, Supervision, Swagger } from "./Supervision";

const pages = [
  ["resume", "Vue d’ensemble", LayoutDashboard],
  ["contrats", "Contrats", FileText],
  ["reservations", "Réservations", CalendarRange],
  ["paiements", "Paiements", Wallet],
  ["agences", "Agences", Building2],
  ["vehicules", "Véhicules", CarFront],
  ["clients", "Clients", Users],
  ["employes", "Employés", UserRound],
  ["maintenances", "Maintenances", Wrench],
  ["equipements", "Équipements", Package],
  ["journal", "Journal local", History],
  ["supervision", "Supervision", Activity],
  ["swagger", "Swagger UI", BookOpen],
] as const;
type Agency = {
  idAgence: number;
  nom: string;
  adresse: string;
  ville: string;
  telephone: string;
};
function useList<T>(path: string) {
  return useQuery({
    queryKey: [path],
    queryFn: async () => {
      const data = await api<T[] | T>(path);
      return Array.isArray(data) ? data : [data];
    },
    enabled: !!path,
  });
}
function Contracts({
  items,
  edit,
}: {
  items: Contract[];
  edit?: (operation: Operation) => void;
}) {
  return (
    <Table
      head={[
        "Contrat",
        "Signature",
        "Montant",
        "Statut",
        ...(edit ? ["Actions"] : []),
      ]}
      rows={items.map((c) => [
        "#" + c.idContrat,
        formatDate(c.dateSignature),
        money(c.montantTotal),
        <span className={c.valide ? "badge valid" : "badge"}>
          {c.valide ? "Valide" : "Non valide"}
        </span>,
        ...(edit
          ? [
              <div className="actions">
                <button
                  title="Modifier"
                  onClick={() => edit({ mode: "Modifier", contract: c })}
                >
                  <Pencil />
                </button>
                <button
                  title="Supprimer"
                  onClick={() => edit({ mode: "Supprimer", contract: c })}
                >
                  <Trash2 />
                </button>
              </div>,
            ]
          : []),
      ])}
    />
  );
}
function Overview() {
  const revenue = useList<Revenue>("autoloc/jpql/chiffre-affaires");
  const people = useList<Client>("autoloc/jpql/top-clients");
  const contracts = useList<Contract>("contrats");
  const payments = useList<Payment>("paiements");
  const bookings = useList<Booking>("reservations");
  const error = [revenue, people, contracts, payments].find(
    (r) => r.error,
  )?.error;
  if (error) return <p role="alert">{error.message}</p>;
  if (!revenue.data || !people.data || !payments.data || !contracts.data)
    return <Spinner />;
  const total = revenue.data.reduce((sum, a) => sum + a.chiffreAffaires, 0);
  const paid = payments.data.reduce((sum, a) => sum + a.montant, 0);
  const metrics = [
    ["Chiffre d’affaires", money(total), ChartColumn],
    ["Paiements reçus", money(paid), Wallet],
    ["Contrats", contracts.data.length, FileText],
    ["Agences", revenue.data.length, Building2],
  ] as const;
  return (
    <>
      <div className="metrics">
        {metrics.map(([label, value, Icon]) => (
          <article key={label}>
            <div className="row">
              {label}
              <Icon />
            </div>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      {bookings.error ? (
        <article className="histogram">
          <h3>Réservations</h3>
          <p role="alert">{bookings.error.message}</p>
          <button
            className="dark"
            disabled={bookings.isFetching}
            onClick={() => bookings.refetch()}
          >
            {bookings.isFetching ? <Spinner /> : <RefreshCw />} Réessayer
          </button>
        </article>
      ) : bookings.data ? (
        <Histogram items={bookings.data} />
      ) : (
        <Spinner />
      )}
      <div className="panels">
        <article>
          <h3>Chiffre d’affaires par agence</h3>
          {revenue.data.length === 0 && <p>Aucune agence.</p>}
          {revenue.data.map((a) => (
            <div key={a.idAgence} className="bar">
              <div className="row">
                <span>{a.nom}</span>
                <b>{money(a.chiffreAffaires)}</b>
              </div>
              <div>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width:
                      (100 * a.chiffreAffaires) /
                        (revenue.data[0].chiffreAffaires || 1) +
                      "%",
                  }}
                />
              </div>
            </div>
          ))}
        </article>
        <article>
          <h3>Clients les plus actifs</h3>
          {!people.data.length && <p>Aucune réservation.</p>}
          {people.data.map((c) => (
            <div className="person" key={c.idClient}>
              <b>
                {c.prenom[0]}
                {c.nom[0]}
              </b>
              <span>
                {c.prenom} {c.nom}
                <small>Client n° {c.idClient}</small>
              </span>
              <small>{c.nombreReservations} rés.</small>
            </div>
          ))}
        </article>
      </div>
      <article>
        <div className="row">
          <h3>Derniers contrats</h3>
          <Link to="/gestion/contrats">
            Tout voir <ArrowUpRight size={16} />
          </Link>
        </div>
        <Contracts
          items={[...contracts.data]
            .sort((a, b) => b.idContrat - a.idContrat)
            .slice(0, 5)}
        />
      </article>
    </>
  );
}

type Operation = {
  mode: "Créer" | "Modifier" | "Supprimer" | "Affecter";
  contract?: Contract;
};
function Editor({
  op,
  close,
}: {
  op: Operation;
  close: (message?: string) => void;
}) {
  const { contract, mode } = op;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [start, setStart] = useState("");
  const cache = useQueryClient();
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(
      new FormData(event.currentTarget),
    ) as Record<string, string>;
    setBusy(true);
    setError("");
    try {
      let message: string;
      if (mode === "Supprimer") {
        await api("contrats/" + contract!.idContrat, "DELETE");
        message = "Contrat n° " + contract!.idContrat + " supprimé";
      } else {
        const result =
          mode === "Affecter"
            ? await api<Contract>(
                "contrats/affecter-reservation?" + new URLSearchParams(data),
                "POST",
              )
            : await api<Contract>(
                contract ? "contrats/" + contract.idContrat : "contrats",
                contract ? "PUT" : "POST",
                {
                  dateSignature: data.dateSignature,
                  valide: data.valide === "on",
                  montantTotal: Number(data.montantTotal),
                },
              );
        message =
          "Contrat n° " +
          result.idContrat +
          " " +
          { Créer: "créé", Modifier: "modifié", Affecter: "affecté" }[mode];
      }
      log(message);
      cache.invalidateQueries();
      close(message);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Modal
      title={
        mode +
        " " +
        (contract ? "le contrat n° " + contract.idContrat : "un contrat")
      }
      busy={busy}
      close={() => close()}
    >
      <form onSubmit={send}>
        {mode === "Supprimer" ? (
          <p>
            Cette suppression est définitive et peut aussi effacer les paiements
            associés. Confirmez-vous la suppression ?
          </p>
        ) : (
          <>
            <label>
              Date de signature
              <input
                type="date"
                required
                name="dateSignature"
                defaultValue={contract?.dateSignature || day()}
              />
            </label>
            {mode === "Affecter" ? (
              <>
                <p>
                  Les dates doivent correspondre à une seule réservation sans
                  contrat.
                </p>
                <label>
                  Début
                  <input
                    name="dateDebut"
                    type="date"
                    required
                    onChange={(e) => setStart(e.target.value)}
                  />
                </label>
                <label>
                  Fin
                  <input name="dateFin" type="date" min={start} required />
                </label>
              </>
            ) : (
              <>
                <label>
                  Montant total (DT)
                  <input
                    name="montantTotal"
                    type="number"
                    required
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    defaultValue={contract?.montantTotal}
                  />
                </label>
                <label>
                  <input
                    name="valide"
                    type="checkbox"
                    defaultChecked={contract?.valide}
                  />{" "}
                  Contrat valide
                </label>
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? <Spinner /> : mode}
        </button>
      </form>
    </Modal>
  );
}

type Field = [string, string, ("number" | "date")?];
type Filter = { label: string; url: string; fields: Field[] };
const filters: Record<string, Filter[]> = {
  contrats: [
    { label: "Tous", url: "contrats", fields: [] },
    {
      label: "Par numéro",
      url: "contrats/",
      fields: [["id", "N° contrat", "number"]],
    },
    {
      label: "Par client",
      url: "autoloc/keyword/contrats-client",
      fields: [
        ["nom", "Nom"],
        ["prenom", "Prénom"],
      ],
    },
    {
      label: "Échéances",
      url: "autoloc/jpql/contrats-echeance",
      fields: [["heures", "Dans les prochaines heures", "number"]],
    },
  ],
  paiements: [
    { label: "Tous", url: "paiements", fields: [] },
    {
      label: "Par numéro",
      url: "paiements/",
      fields: [["id", "N° paiement", "number"]],
    },
  ],
  agences: [
    { label: "Toutes", url: "agences", fields: [] },
    {
      label: "Agences avec contrat supérieur au montant indiqué",
      url: "autoloc/keyword/agences",
      fields: [["montant", "Montant (DT)", "number"]],
    },
  ],
  reservations: [
    { label: "Toutes", url: "reservations", fields: [] },
    {
      label: "Rechercher par date de fin de location",
      url: "autoloc/keyword/reservations",
      fields: [
        ["idClient", "N° client", "number"],
        ["idVehicule", "N° véhicule", "number"],
        ["debut", "Du", "date"],
        ["fin", "Au", "date"],
      ],
    },
  ],
};
function Records({ page }: { page: string }) {
  const options = filters[page];
  const [filter, setFilter] = useState(options[0]);
  const [url, setUrl] = useState(filter.fields.length ? "" : filter.url);
  const [op, setOp] = useState<Operation>();
  const [message, setMessage] = useState("");
  const [start, setStart] = useState("");
  const query = useList<Contract | Payment | Booking | Agency>(url);
  const items = query.data;
  const bookings =
    page === "reservations" && items
      ? [...(items as Booking[])].sort(
          (a, b) => b.idReservation - a.idReservation,
        )
      : [];
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    const path = filter.url + (data.id || "?" + new URLSearchParams(data));
    if (path === url) query.refetch();
    else setUrl(path);
  }
  return (
    <>
      {page === "contrats" && (
        <div className="actions tools">
          <button className="dark" onClick={() => setOp({ mode: "Affecter" })}>
            <FilePlus2 />
            Affecter à une réservation
          </button>
          <button className="primary" onClick={() => setOp({ mode: "Créer" })}>
            <Plus />
            Créer un contrat
          </button>
        </div>
      )}
      {op && (
        <Editor
          op={op}
          close={(m) => {
            setOp(undefined);
            setMessage(m || "");
            if (m) {
              setFilter(options[0]);
              setUrl("contrats");
            }
          }}
        />
      )}
      {message && <p role="status">{message}</p>}
      <article>
        {options.length === 1 ? (
          <h3>{filter.label}</h3>
        ) : (
          <div className="tabs">
            {options.map((f) => (
              <button
                key={f.url}
                className={filter === f ? "selected" : ""}
                onClick={() => {
                  setMessage("");
                  setUrl(f.fields.length ? "" : f.url);
                  setFilter(f);
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
        {!!filter.fields.length && (
          <form key={filter.url} className="filters" onSubmit={submit}>
            {filter.fields.map(([key, label, type]) => (
              <label key={key}>
                {label}
                <input
                  name={key}
                  required
                  type={type || "text"}
                  step={key === "montant" ? "0.01" : undefined}
                  min={
                    type === "number"
                      ? key === "montant" || key === "heures"
                        ? 0
                        : 1
                      : key === "fin"
                        ? start
                        : undefined
                  }
                  max={key === "heures" ? 876000 : undefined}
                  onChange={(e) => {
                    if (key === "debut") setStart(e.target.value);
                    setUrl("");
                  }}
                />
              </label>
            ))}
            <button className="dark">
              <Search />
              Rechercher
            </button>
          </form>
        )}
        {query.isFetching ? (
          <Spinner />
        ) : query.error ? (
          <p role="alert">{query.error.message}</p>
        ) : (
          items &&
          (page === "contrats" ? (
            <Contracts
              key={url}
              items={[...(items as Contract[])].sort(
                (a, b) => b.idContrat - a.idContrat,
              )}
              edit={setOp}
            />
          ) : page === "paiements" ? (
            <Table
              key={url}
              head={["Paiement", "Date", "Montant", "Mode", "Contrat"]}
              rows={[...(items as Payment[])]
                .sort((a, b) => b.idPaiement - a.idPaiement)
                .map((p) => [
                  "#" + p.idPaiement,
                  formatDate(p.datePaiement),
                  money(p.montant),
                  p.modePaiement,
                  p.idContrat,
                ])}
            />
          ) : page === "agences" ? (
            <Table
              key={url}
              head={["Agence", "Nom", "Ville", "Adresse", "Téléphone"]}
              rows={(items as Agency[]).map((a) => [
                a.idAgence,
                a.nom,
                a.ville,
                a.adresse,
                a.telephone,
              ])}
            />
          ) : (
            <BookingTable key={url} items={bookings} />
          ))
        )}
      </article>
    </>
  );
}

function Journal() {
  const entries = read<Entry[]>("events", []);
  return (
    <article>
      <h3>Activité sur cet appareil</h3>
      <p>
        Les 100 dernières modifications effectuées depuis ce navigateur sont
        conservées localement. Ce journal peut être effacé et ne couvre pas les
        autres postes.
      </p>
      <Table
        head={["Horodatage local", "Action"]}
        rows={entries.map((e) => [
          new Date(e.date).toLocaleString("fr-FR"),
          e.action,
        ])}
      />
    </article>
  );
}
const directories: Record<string, [string, string][]> = {
  vehicules: [
    ["Véhicule", "idVehicule"],
    ["Marque", "marque"],
    ["Modèle", "modele"],
    ["Immatriculation", "immatriculation"],
    ["Catégorie", "categorie"],
    ["Tarif journalier", "tarifJournalier"],
    ["État du parc", "statut"],
    ["Agence", "idAgence"],
  ],
  clients: [
    ["Client", "idClient"],
    ["Prénom", "prenom"],
    ["Nom", "nom"],
    ["Inscription", "dateInscription"],
  ],
  employes: [
    ["Employé", "idEmploye"],
    ["Prénom", "prenom"],
    ["Nom", "nom"],
    ["Rôle", "role"],
    ["Agence", "idAgence"],
  ],
  equipements: [
    ["Équipement", "idEquipement"],
    ["Libellé", "libelle"],
  ],
  maintenances: [
    ["Maintenance", "idMaintenance"],
    ["Véhicule", "idVehicule"],
    ["Début", "dateDebut"],
    ["Fin", "dateFin"],
    ["Intervention", "description"],
  ],
};
function Directory({ page }: { page: string }) {
  const query = useList<Record<string, string | number | null>>(page);
  const schema = directories[page];
  const [term, setTerm] = useState("");
  if (query.error) return <p role="alert">{query.error.message}</p>;
  if (!query.data) return <Spinner />;
  const rows = query.data
    .map((item) =>
      schema.map(([, key]) => {
        const v = item[key];
        if (v == null) return "—";
        if (key.startsWith("date")) return formatDate(String(v));
        if (key === "tarifJournalier") return money(Number(v));
        return String(v).replaceAll("_", " ");
      }),
    )
    .filter((row) => row.join(" ").toLowerCase().includes(term.toLowerCase()));
  return (
    <article>
      <div className="row directory">
        <strong>
          {rows.length} résultat{rows.length > 1 ? "s" : ""}
        </strong>
        <input
          type="search"
          placeholder="Rechercher dans la liste"
          aria-label="Rechercher dans la liste"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>
      <Table key={term} head={schema.map(([label]) => label)} rows={rows} />
    </article>
  );
}
export default function Dashboard({ page }: { page?: string }) {
  const client = useQueryClient();
  const health = useHealth();
  const [id, title] = pages.find((p) => p[0] === page) || pages[0];
  const [version, setVersion] = useState(0);
  return (
    <div className="dashboard">
      <aside>
        <Logo />
        <small className="groupTitle">Gestion</small>
        <div className="side">
          {pages.map(([key, label, Icon]) => (
            <Link
              aria-current={key === id ? "page" : undefined}
              className={key === id ? "selected" : ""}
              key={key}
              to={"/gestion/" + key}
            >
              <Icon />
              {label}
            </Link>
          ))}
        </div>
        <Link className="back" to="/">
          <ArrowLeft />
          Retour au site
        </Link>
        <Esprit />
      </aside>
      <motion.main
        key={id + version}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="row heading">
          <div>
            <div className="eyebrow">Espace de gestion</div>
            <h2>
              {title}
              <span>.</span>
            </h2>
          </div>
          <div className="actions">
            <Indicator last={health.last} />
            <button
              className="circle"
              aria-label="Actualiser"
              onClick={() =>
                id === "journal"
                  ? setVersion((v) => v + 1)
                  : client.invalidateQueries()
              }
            >
              <RefreshCw />
            </button>
          </div>
        </div>
        {id === "supervision" ? (
          <Supervision health={health} />
        ) : id === "swagger" ? (
          <Swagger />
        ) : id === "resume" ? (
          <Overview />
        ) : id === "journal" ? (
          <Journal />
        ) : directories[id] ? (
          <Directory page={id} />
        ) : (
          <Records page={id} />
        )}
      </motion.main>
    </div>
  );
}
