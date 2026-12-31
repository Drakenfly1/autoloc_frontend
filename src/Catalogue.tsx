import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  CarFront,
  CalendarDays,
  Phone,
  ChevronLeft,
} from "lucide-react";
import {
  api,
  categories,
  day,
  formatDate,
  money,
  types,
  type Vehicle,
  type Agency,
} from "./api";
import { Spinner, Esprit } from "./ui";
import { Reserve } from "./Home";
import "./catalogue.css";

const photo = (v: Vehicle) => "/car" + types.indexOf(v.categorie) + ".webp";
function useAgencies() {
  return useQuery({
    queryKey: ["agences"],
    queryFn: () => api<Agency[]>("agences"),
  });
}
function useFleet(debut = "", fin = "") {
  const query = debut ? "?" + new URLSearchParams({ debut, fin }) : "";
  return useQuery({
    queryKey: ["vehicules/disponibles", query],
    queryFn: () => api<Vehicle[]>("vehicules/disponibles" + query),
    enabled: !debut || fin >= debut,
  });
}
const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "60px" },
};
export function Fleet({
  preview = false,
  agency,
}: {
  preview?: boolean;
  agency?: Agency;
}) {
  const [params, setParams] = useSearchParams();
  const filter = preview ? "" : params.get("categorie");
  const city = preview ? "" : params.get("ville");
  const cars = useFleet(),
    agencies = useAgencies();
  const agencyOf = (v: Vehicle) =>
    agencies.data?.find((a) => a.idAgence === v.idAgence);
  const list = (cars.data || []).filter(
    (v) =>
      (!filter || v.categorie === filter) &&
      (!agency || v.idAgence === agency.idAgence) &&
      (!city || city === agencyOf(v)?.ville),
  );
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { preventScrollReset: true });
  }
  const shown = preview ? list.slice(0, 3) : list;
  return (
    <section className="wrap block fleet">
      <div className="row">
        <div>
          <div className="eyebrow">
            {agency ? agency.nom : "Catalogue"} · {formatDate(day())}
          </div>
          <h2>
            Disponibles aujourd’hui<span>.</span>
          </h2>
        </div>
        {preview ? (
          <Link className="dark" to="/vehicules">
            Tout le catalogue <ArrowRight />
          </Link>
        ) : (
          <Link className="dark" to="/#recherche">
            <CalendarDays /> Autres dates
          </Link>
        )}
      </div>
      {!preview && (
        <div className="choices">
          {["", ...types].map((k) => (
            <button
              key={k}
              aria-pressed={(filter || "") === k}
              onClick={() => update("categorie", k)}
            >
              {categories[k as keyof typeof categories] || "Toutes"}
            </button>
          ))}
          {!agency && (
            <select
              aria-label="Ville"
              value={city || ""}
              onChange={(e) => update("ville", e.target.value)}
            >
              <option value="">Toutes les villes</option>
              {[...new Set(agencies.data?.map((a) => a.ville))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {cars.isPending || agencies.isPending ? (
        <Spinner />
      ) : cars.error || agencies.error ? (
        <p role="alert">{(cars.error || agencies.error)?.message}</p>
      ) : shown.length ? (
        <div className="grid">
          {shown.map((v) => (
            <motion.article {...reveal} key={v.idVehicule} className="listing">
              <Link to={"/vehicules/" + v.idVehicule}>
                <div className="vehicle-photo">
                  <img
                    loading="lazy"
                    src={photo(v)}
                    alt={"Illustration · " + categories[v.categorie]}
                  />
                  <small>{categories[v.categorie]}</small>
                </div>
                <div className="vehicle-copy">
                  <h3>
                    {v.marque} {v.modele}
                  </h3>
                  <p>
                    <MapPin />
                    {agencyOf(v)?.ville} · {agencyOf(v)?.nom}
                  </p>
                  <div className="row">
                    <strong>
                      {money(v.tarifJournalier)} <small>/ jour</small>
                    </strong>
                    <span>
                      Voir la fiche <ArrowUpRight />
                    </span>
                  </div>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>
      ) : (
        <p>
          Aucun véhicule libre aujourd’hui pour cette sélection.{" "}
          <Link to="/#recherche">Vérifier une autre période →</Link>
        </p>
      )}
    </section>
  );
}

export function CarPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [start, setStart] = useState(params.get("debut") || day());
  const [end, setEnd] = useState(params.get("fin") || start);
  const [reserve, setReserve] = useState(false);
  const car = useQuery({
    queryKey: ["vehicules", id],
    queryFn: () => api<Vehicle>("vehicules/" + id),
  });
  const agencies = useAgencies();
  const fleet = useFleet(start, end);
  const v = car.data;
  if (car.isPending || agencies.isPending) return <Spinner />;
  if (!v || car.error || agencies.error)
    return (
      <p className="wrap block" role="alert">
        {car.error?.message ||
          agencies.error?.message ||
          "Véhicule introuvable"}
      </p>
    );
  const agency = agencies.data?.find((a) => a.idAgence === v.idAgence);
  const ok =
    start >= day() &&
    end >= start &&
    fleet.data?.some((c) => c.idVehicule === v.idVehicule);
  const days = 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
  return (
    <section className="wrap block fleet">
      <Link to="/vehicules" className="guideLink">
        <ChevronLeft />
        Catalogue
      </Link>
      <div className="carDetail">
        <figure>
          <img src={photo(v)} alt={categories[v.categorie]} />
          <figcaption>
            Illustration de catégorie · Photo non contractuelle
          </figcaption>
        </figure>
        <article>
          <div className="eyebrow">
            {categories[v.categorie]} · Véhicule n° {id}
          </div>
          <h2>
            {v.marque} {v.modele}
          </h2>
          <p>
            {v.immatriculation} · {money(v.tarifJournalier)} par jour
          </p>
          {agency && (
            <Link className="guideLink" to={"/agences/" + v.idAgence}>
              <MapPin />
              {agency.nom} · {agency.ville}
              <ArrowUpRight />
            </Link>
          )}
          <div className="dates">
            <label>
              Départ
              <input
                type="date"
                min={day()}
                value={start}
                onChange={(e) => {
                  setStart(e.target.value);
                  if (end < e.target.value) setEnd(e.target.value);
                }}
              />
            </label>
            <label>
              Retour
              <input
                type="date"
                min={start}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </div>
          <div aria-live="polite" className="total">
            {fleet.isFetching ? (
              <Spinner />
            ) : fleet.error ? (
              <p role="alert">{fleet.error.message}</p>
            ) : ok ? (
              <div className="row">
                <span>
                  {days} jour{days > 1 ? "s" : ""} · retour inclus
                </span>
                <strong>{money(days * v.tarifJournalier)}</strong>
              </div>
            ) : (
              "Sélectionnez une période disponible."
            )}
          </div>
          <button
            className="primary"
            disabled={!ok || fleet.isFetching || !agency || !!fleet.error}
            onClick={() => setReserve(true)}
          >
            Réserver <ArrowRight />
          </button>
          {reserve && agency && (
            <Reserve
              car={v}
              q={{
                debut: start,
                fin: end,
                ville: agency.ville,
                categorie: v.categorie,
              }}
              close={(done) => {
                setReserve(false);
                if (done) fleet.refetch();
              }}
            />
          )}
        </article>
      </div>
    </section>
  );
}

export function Locations() {
  const { id } = useParams();
  const agencies = useAgencies();
  const cars = useFleet();
  if (agencies.isPending) return <Spinner />;
  if (agencies.error) return <p role="alert">{agencies.error.message}</p>;
  const list = agencies.data.filter((a) => !id || String(a.idAgence) === id);
  return (
    <>
      <section className="wrap block fleet">
        <div className="eyebrow">Réseau AutoLoc</div>
        <h2>
          {id ? list[0]?.nom || "Agence introuvable" : "Nos agences"}
          <span>.</span>
        </h2>
        <p>
          Choisissez votre point de départ et consultez les coordonnées et les
          véhicules disponibles sur place.
        </p>
        <div className="grid">
          {list.map((a) => (
            <motion.article {...reveal} key={a.idAgence} className="branch">
              <h3>{a.ville}</h3>
              <p>
                {a.nom}
                <br />
                {a.adresse}
              </p>
              <a className="guideLink" href={"tel:" + a.telephone}>
                <Phone />
                {a.telephone}
              </a>
              <Link
                to={id ? "/agences" : "/agences/" + a.idAgence}
                className="guideLink"
              >
                <CarFront />
                {id
                  ? "Toutes les agences"
                  : cars.data
                    ? cars.data.filter((v) => v.idAgence === a.idAgence)
                        .length + " disponible(s)"
                    : "Voir l’agence"}
                <ArrowRight />
              </Link>
            </motion.article>
          ))}
        </div>
      </section>
      {id && list[0] && <Fleet agency={list[0]} />}
    </>
  );
}
export function About() {
  return (
    <section className="wrap block fleet">
      <article className="aboutAuto">
        <div className="eyebrow">À propos</div>
        <h2>
          AutoLoc, un projet
          <br />
          né à ESPRIT<span>.</span>
        </h2>
        <p>
          De la première recherche au suivi du contrat, AutoLoc relie les
          conducteurs aux agences de location tunisiennes. Chaque disponibilité
          est calculée à partir du parc et des réservations enregistrées.
        </p>
        <Esprit />
      </article>
      <div className="grid">
        {[
          [
            "/vehicules",
            "Le parc",
            "Comparez les tarifs et consultez les fiches des voitures libres aujourd’hui.",
          ],
          [
            "/agences",
            "Les agences",
            "Trouvez un point de départ et contactez votre agence.",
          ],
          [
            "/service",
            "La location",
            "Découvrez le calcul des tarifs, la réservation et le contrat.",
          ],
        ].map(([to, title, text]) => (
          <motion.article {...reveal} key={to} className="branch">
            <Link to={to}>
              <h3 className="row">
                {title}
                <ArrowUpRight />
              </h3>
              <p>{text}</p>
            </Link>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
