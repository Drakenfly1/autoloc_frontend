import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Fleet } from "./Catalogue";
import { useRef, useState, type FormEvent } from "react";
import { motion, useScroll } from "motion/react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  MapPin,
  CalendarDays,
  CarFront,
  Search,
  LayoutDashboard,
  ChevronDown,
  Menu,
  X,
  CheckCircle2,
  FileSignature,
  KeyRound,
  ArrowUp,
} from "lucide-react";
import {
  api,
  available,
  categories,
  types,
  day,
  formatDate,
  money,
  read,
  save,
  log,
  type Vehicle,
  type Query,
  type Category,
  type Booking,
} from "./api";
import { Esprit, Logo, Modal, Spinner } from "./ui";

function initial(): Query {
  const q = read<Partial<Query>>("search", {});
  return {
    ville: q.ville || "Tunis",
    categorie:
      q.categorie && types.includes(q.categorie) ? q.categorie : "CITADINE",
    debut: q.debut && q.debut >= day() ? q.debut : day(1),
    fin: q.fin && q.fin >= day(1) ? q.fin : day(4),
  };
}
export function Reserve({
  car,
  q,
  close,
}: {
  car: Vehicle;
  q: Query;
  close: (done: boolean) => void;
}) {
  const cache = useQueryClient();
  const [receipt, setReceipt] = useState<Booking>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const days = (Date.parse(q.fin) - Date.parse(q.debut)) / 86400000 + 1;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const idClient = Number(new FormData(e.currentTarget).get("idClient"));
    setBusy(true);
    setError("");
    try {
      const current = (await available(q)).find(
        (v) => v.idVehicule === car.idVehicule,
      );
      if (current?.tarifJournalier !== car.tarifJournalier)
        throw Error("Disponibilité ou tarif modifié. Relancez la recherche.");
      const result = await api<Booking>("reservations/avec-contrat", "POST", {
        dateDebut: q.debut,
        dateFin: q.fin,
        dateSignature: day(),
        statut: "EN_ATTENTE",
        idClient,
        idVehicule: car.idVehicule,
      });
      setReceipt(result);
      cache.invalidateQueries({ refetchType: "none" });
      log(
        "Réservation n° " +
          result.idReservation +
          " créée avec contrat n° " +
          result.idContrat,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={receipt ? "Demande enregistrée" : "Votre réservation"}
      busy={busy}
      close={() => close(!!receipt)}
    >
      {receipt ? (
        <>
          <CheckCircle2 color="green" size={48} />
          <p>
            Réservation n° {receipt.idReservation} en attente. Votre contrat n°{" "}
            {receipt.idContrat} a été créé. Conservez ces références et le
            numéro du véhicule pour le suivi.
          </p>
        </>
      ) : null}
      <h3>
        {car.marque} {car.modele} · n° {car.idVehicule}
      </h3>
      <p>
        {q.ville} · {formatDate(q.debut)} — {formatDate(q.fin)}
      </p>
      <div className="row total">
        <span>
          {days} jour{days > 1 ? "s" : ""} × {money(car.tarifJournalier)}
        </span>
        <strong>{money(days * car.tarifJournalier)}</strong>
      </div>
      {receipt ? (
        <button className="primary" onClick={() => close(true)}>
          Terminer
        </button>
      ) : (
        <form onSubmit={submit}>
          <label>
            Identifiant client
            <input
              name="idClient"
              onChange={() => setError("")}
              type="number"
              min="1"
              max={Number.MAX_SAFE_INTEGER}
              required
              placeholder="N° fourni par l’agence"
            />
          </label>
          <p>
            Un dossier client existant est nécessaire. Un contrat sera créé avec
            la demande, en attente de validation.
          </p>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? (
              <Spinner />
            ) : (
              <>
                Réserver avec contrat <ArrowRight />
              </>
            )}
          </button>
        </form>
      )}
    </Modal>
  );
}
const steps = [
  {
    icon: Search,
    title: "Explorez les disponibilités",
    text: "Parcourez les voitures libres aujourd’hui ou indiquez votre ville et vos dates pour un prochain trajet.",
  },
  {
    icon: KeyRound,
    title: "Trouvez votre véhicule",
    text: "Comparez les tarifs journaliers des véhicules disponibles sur la période.",
  },
  {
    icon: FileSignature,
    title: "Réservez avec votre agence",
    text: "Saisissez votre identifiant client. Votre demande génère un contrat à valider.",
  },
];
export function Site() {
  const { scrollYProgress } = useScroll();
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  return (
    <main className="site" id="haut">
      {" "}
      <header
        className="sitebar"
        onKeyDown={(e) => {
          if (e.key === "Escape") setMenu(false);
        }}
      >
        <motion.div className="progress" style={{ scaleX: scrollYProgress }} />
        <div className="wrap row">
          <Logo />
          <nav className={menu ? "open" : ""} onClick={() => setMenu(false)}>
            {[
              ["/", "Accueil"],
              ["/vehicules", "Véhicules"],
              ["/agences", "Agences"],
              ["/service", "Location"],
              ["/esprit", "À propos"],
            ].map(([to, label]) => (
              <NavLink to={to} key={to} end={to === "/"}>
                {label}
              </NavLink>
            ))}
          </nav>
          <Link className="dark" to="/gestion/resume">
            <LayoutDashboard size={17} /> Tableau de bord
          </Link>
          <button
            className="burger"
            aria-expanded={menu}
            aria-label="Menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Outlet />
      </motion.div>{" "}
      <footer id="esprit">
        <div className="wrap">
          <div className="row">
            <Logo />
            <a href="#haut" className="circle" aria-label="Haut de page">
              <ArrowUp />
            </a>
          </div>
          <h2>
            La mobilité, dans l’esprit
            <br />
            de l’innovation<span>.</span>
          </h2>
          <div className="row">
            <p>
              AutoLoc · Projet de location automobile réalisé à ESPRIT, Tunisie.
            </p>
            <Esprit />
          </div>
        </div>
      </footer>
    </main>
  );
}

export function Guide({ detailed = false }: { detailed?: boolean }) {
  return (
    <section id="service" className="wrap block">
      <div className="eyebrow">Comment ça marche ?</div>
      <h2>
        Votre location en trois étapes<span>.</span>
      </h2>
      <div className="grid">
        {steps.map(({ title, text, icon: Icon }, i) => (
          <motion.article
            key={title}
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <div className="row">
              <Icon />0{i + 1}
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
          </motion.article>
        ))}
      </div>
      {detailed ? (
        <div className="guideHelp">
          <h3>Avant votre départ</h3>
          <p>
            Le jour de départ et le jour de retour sont facturés. Pour un départ
            le 5 et un retour le 7, comptez trois jours. Une réservation en
            attente bloque déjà les dates.
          </p>
          <h3>Retrouver votre dossier</h3>
          <p>
            Gardez les numéros du contrat et de la réservation affichés à la
            confirmation. Votre agence pourra retrouver votre dossier et
            vérifier la validité du contrat.
          </p>
          <Link className="dark" to="/vehicules">
            Choisir ma voiture <ArrowRight />
          </Link>
        </div>
      ) : (
        <Link className="guideLink" to="/service">
          Consulter le guide de location <ArrowRight />
        </Link>
      )}
    </section>
  );
}
export default function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState(initial);
  const [order, setOrder] = useState(types);
  const [results, setResults] = useState<Vehicle[]>();
  const [search, setSearch] = useState<Query>();
  const [error, setError] = useState("");
  const [car, setCar] = useState<Vehicle>();
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const section = useRef<HTMLElement>(null);
  function change(patch: Partial<Query>) {
    setQ({ ...q, ...patch });
    setResults(undefined);
    setSearch(undefined);
    setError("");
  }
  async function find(criteria: Query) {
    const query = { ...criteria, ville: criteria.ville.trim() };
    setBusy(true);
    setError("");
    setSearch(query);
    save("search", query);
    setResults(undefined);
    try {
      setResults(await available(query));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      requestAnimationFrame(() =>
        section.current?.scrollIntoView({ block: "start" }),
      );
    }
  }
  function choose(categorie: Category) {
    navigate("/vehicules?categorie=" + categorie);
  }
  return (
    <>
      {" "}
      <section className="hero">
        <div className="scene" />
        <motion.div
          className="wrap pitch"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
        >
          <div className="eyebrow">Location de voitures en Tunisie</div>
          <h1>
            La route
            <br />
            est <em>à vous</em>
            <span>.</span>
          </h1>
          <p>
            De la ville aux grands espaces, trouvez le véhicule
            <br className="wide" /> qui vous accompagne partout en Tunisie.
          </p>
        </motion.div>
        <form
          ref={form}
          id="recherche"
          className="wrap search"
          onSubmit={(e) => {
            e.preventDefault();
            find(q);
          }}
        >
          <fieldset disabled={busy}>
            <label>
              <MapPin />
              Ville de départ
              <input
                aria-label="Ville de départ"
                placeholder="Votre ville"
                pattern=".*\S.*"
                required
                value={q.ville}
                onChange={(e) => change({ ville: e.target.value })}
              />
            </label>
            <label>
              <CarFront />
              Catégorie
              <select
                value={q.categorie}
                onChange={(e) =>
                  change({ categorie: e.target.value as Category })
                }
              >
                {types.map((k) => (
                  <option key={k} value={k}>
                    {categories[k]}
                  </option>
                ))}
              </select>
              <ChevronDown className="chev" />
            </label>
            {(["debut", "fin"] as const).map((k) => (
              <label key={k}>
                <CalendarDays />
                {k === "debut" ? "Date de départ" : "Date de retour"}
                <span className="date">
                  {q[k] ? formatDate(q[k]) : "Choisir une date"}
                </span>
                <input
                  type="date"
                  min={k === "debut" ? day() : q.debut}
                  required
                  value={q[k]}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker();
                    } catch {
                      /* native calendar */
                    }
                  }}
                  onChange={(e) =>
                    change({
                      [k]: e.target.value,
                      ...(k === "debut" && q.fin < e.target.value
                        ? { fin: e.target.value }
                        : {}),
                    })
                  }
                />
                <ChevronDown className="chev" />
              </label>
            ))}
            <button className="primary">
              {busy ? <Spinner /> : <Search />} Rechercher
            </button>
          </fieldset>
        </form>
      </section>
      {(results || error) && search && (
        <section
          ref={section}
          className="wrap block results"
          aria-live="polite"
        >
          <div className="row">
            <div>
              <div className="eyebrow">
                {search.ville} · {categories[search.categorie]}
              </div>
              <h2>Disponibilités</h2>
            </div>
            <a href="#recherche">Modifier la recherche ↑</a>
          </div>
          {error ? (
            <p role="alert">{error}</p>
          ) : !results?.length ? (
            <p>
              Aucun véhicule disponible. Essayez une autre ville, catégorie ou
              période.
            </p>
          ) : (
            <div className="grid">
              {results.map((v) => (
                <article className="result" key={v.idVehicule}>
                  <img
                    src={"/car" + types.indexOf(v.categorie) + ".webp"}
                    alt="Illustration de catégorie"
                  />
                  <div>
                    <h3>
                      <Link
                        to={
                          "/vehicules/" +
                          v.idVehicule +
                          "?" +
                          new URLSearchParams(search)
                        }
                      >
                        {v.marque} {v.modele}
                      </Link>
                    </h3>
                    <p>
                      N° {v.idVehicule} · {v.immatriculation} · Agence{" "}
                      {v.idAgence}
                    </p>
                    <div className="row">
                      <b>{money(v.tarifJournalier)} / jour</b>
                      <button className="dark" onClick={() => setCar(v)}>
                        Réserver <ArrowUpRight />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          {car && (
            <Reserve
              car={car}
              q={search}
              close={(done) => {
                setCar(undefined);
                if (done) find(search);
              }}
            />
          )}
        </section>
      )}
      {!search || (!results?.length && !busy) ? <Fleet preview /> : null}
      <section id="vehicules" className="wrap block">
        <div className="row">
          <div>
            <div className="eyebrow">Notre flotte</div>
            <h2>
              Explorez par catégorie<span>.</span>
            </h2>
          </div>
          <div className="actions">
            <button
              className="circle"
              aria-label="Catégorie précédente"
              onClick={() => setOrder([order[3], ...order.slice(0, 3)])}
            >
              <ArrowLeft />
            </button>
            <button
              className="circle"
              aria-label="Catégorie suivante"
              onClick={() => setOrder([...order.slice(1), order[0]])}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="categories">
          {order.map((k) => (
            <motion.button
              layout
              transition={{ duration: 0.38 }}
              key={k}
              onClick={() => choose(k)}
            >
              <img src={"/car" + types.indexOf(k) + ".webp"} alt="" />
              <span>{categories[k]}</span>
              <ArrowUpRight />
            </motion.button>
          ))}
        </div>
      </section>
      <Guide />
    </>
  );
}
