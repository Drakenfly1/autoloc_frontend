import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowUpRight,
  Database,
  Play,
  Terminal,
  Clock3,
  RefreshCw,
  BookOpen,
} from "lucide-react";
import { documentation } from "./swagger";
import { Spinner } from "./ui";
import "./supervision.css";

type Probe = {
  at: number;
  status: number;
  ms: number;
  ok: boolean;
  note: string;
};
const endpoint = "/api/autoloc/jpql/chiffre-affaires";
const time = (value: string | number) =>
  new Date(value).toLocaleTimeString("fr-FR");
export function useHealth() {
  const [history, setHistory] = useState<Probe[]>([]);
  const query = useQuery({
    queryKey: ["health"],
    networkMode: "always",
    refetchInterval: 15000,
    queryFn: async () => {
      const start = performance.now();
      let status = 0,
        ok = false,
        note = "";
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        status = response.status;
        if (response.ok) {
          const data = await response.json();
          ok =
            Array.isArray(data) &&
            data.every(
              (row) =>
                typeof row?.idAgence === "number" &&
                typeof row.chiffreAffaires === "number",
            );
          note = ok ? "Lecture des agences réussie" : "Réponse inattendue";
        } else note = "Erreur HTTP " + status;
      } catch (e) {
        note = status
          ? "Réponse illisible"
          : e instanceof Error && e.name === "TimeoutError"
            ? "Délai de 5 s dépassé"
            : "Connexion impossible";
      }
      return {
        at: Date.now(),
        ms: Math.round(performance.now() - start),
        ok,
        status,
        note,
      };
    },
  });
  const last = query.data;
  useEffect(() => {
    if (last)
      setHistory((previous) =>
        [last, ...previous.filter((p) => p.at !== last.at)].slice(0, 24),
      );
  }, [last]);
  return {
    history,
    last,
    busy: query.isFetching,
    test: () => query.refetch({ cancelRefetch: false }),
  };
}
type Health = ReturnType<typeof useHealth>;
export function Indicator({ last }: { last?: Probe }) {
  return (
    <a
      className={
        "indicator " + (!last ? "waiting" : last.ok ? "online" : "offline")
      }
      href="#gestion/supervision"
    >
      <i />
      {!last ? "Vérification…" : last.ok ? "API en ligne" : "API indisponible"}
    </a>
  );
}
type Startup = {
  source: string;
  entries: { time: string; level: string; message: string }[];
};
function StartupLog() {
  const { data, isError } = useQuery<Startup | null>({
    queryKey: ["startup"],
    refetchInterval: 2500,
    queryFn: async () => {
      const r = await fetch("/_internal/startup", {
        cache: "no-store",
        signal: AbortSignal.timeout(2400),
      });
      return r.ok && r.headers.get("Content-Type")?.includes("application/json")
        ? r.json()
        : null;
    },
  });
  return (
    <article className="startup">
      <div className="row">
        <h3>
          <Terminal /> Démarrage Spring Boot
        </h3>
        <small>{data?.source || "Journal non connecté"}</small>
      </div>
      {!isError && data?.entries?.length ? (
        <div className="terminal" role="log">
          {data.entries.map(({ time: at, level, message }, i) => (
            <div key={i}>
              <time>{time(at)}</time>
              <b className={level}>{level}</b>
              <span>{message}</span>
            </div>
          ))}
        </div>
      ) : (
        <p>
          Pour suivre le démarrage, lancez le serveur avec{" "}
          <code>npm run spring</code> ou <code>npm run demo</code>. Un serveur
          distant nécessite un journal filtré partagé.
        </p>
      )}
    </article>
  );
}
export function Supervision({ health }: { health: Health }) {
  const { last, history, busy, test } = health;
  const successes = history.filter((p) => p.ok).length;
  return (
    <div className="monitor">
      <article className="probe">
        <div className="row">
          <h3>
            <Activity /> Connexion à l’API
          </h3>
          <button className="dark" disabled={busy} onClick={test}>
            {busy ? <Spinner /> : <Play />}Tester maintenant
          </button>
        </div>
        <div className="readings">
          <div>
            <small>
              <Database />
              Lecture en base
            </small>
            <strong>
              {last?.status ? "HTTP " + last.status : last ? "Échec" : "…"}
            </strong>
            <small>{last?.note}</small>
          </div>
          <div>
            <small>
              <Clock3 />
              Temps de réponse
            </small>
            <strong>{last ? last.ms + " ms" : "…"}</strong>
            <small>{last ? "Mesuré à " + time(last.at) : "En attente"}</small>
          </div>
          <div>
            <small>
              <Activity />
              Tests réussis
            </small>
            <strong>
              {successes} / {history.length}
            </strong>
            <small>24 derniers essais</small>
          </div>
        </div>
        <code>GET {endpoint}</code>
        <p>
          Test automatique toutes les 15 secondes lorsque le tableau de bord est
          visible.
        </p>
      </article>
      <StartupLog />
      <article>
        <div className="row">
          <h3>Historique de connexion</h3>
          <a href="#gestion/swagger">
            Swagger UI <ArrowUpRight />
          </a>
        </div>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Heure locale</th>
                <th>Résultat</th>
                <th>Durée</th>
                <th>Détail</th>
              </tr>
            </thead>
            <tbody>
              {history.map((p) => (
                <tr key={p.at}>
                  <td>{time(p.at)}</td>
                  <td>
                    <span className={p.ok ? "badge valid" : "badge"}>
                      {p.ok ? "Réussi" : "Échec"}
                    </span>
                  </td>
                  <td>{p.ms} ms</td>
                  <td>{p.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}
const frame =
  '<!doctype html><html lang="fr"><head><meta charset="utf-8"><link rel="stylesheet" href="/api/swagger-ui/swagger-ui.css"><style>body{margin:0}.swagger-ui .filter-container .operation-filter-input{border-radius:40px;padding:12px 16px;border:1px solid #d7deda;width:100%;font-size:14px;background:#fafbf9}.swagger-ui .opblock-summary-description{color:#5a635d}.swagger-ui .info,.swagger-ui .scheme-container{display:none}.swagger-ui .opblock{border-radius:14px}.swagger-ui .opblock-tag{font-size:17px}.swagger-ui .opblock .opblock-summary-path{font-size:13px;max-width:100%}.swagger-ui .wrapper{padding:0 6px} @media(max-width:570px){.swagger-ui .opblock-summary-control{flex-wrap:wrap}.swagger-ui .opblock-summary-description{width:100%;padding:5px 0}.swagger-ui .opblock-body{overflow:auto}}</style></head><body><div id="swagger-ui"></div><script src="/api/swagger-ui/swagger-ui-bundle.js"></script></body></html>';
type SwaggerFrame = Window & { SwaggerUIBundle?: (config: object) => unknown };
export function Swagger() {
  const [error, setError] = useState(false);
  const {
    data,
    isFetching,
    refetch,
    error: failure,
  } = useQuery({ queryKey: ["documentation"], queryFn: documentation });
  return (
    <article className="swagger">
      <div className="row">
        <h3>
          <BookOpen />
          Documentation interactive
        </h3>
        <button
          className="dark"
          disabled={isFetching}
          onClick={() => {
            setError(false);
            refetch();
          }}
        >
          <RefreshCw />
          Recharger
        </button>
      </div>
      {isFetching ? (
        <Spinner />
      ) : failure ? (
        <p role="alert">{failure.message}</p>
      ) : (
        data && (
          <>
            <div className="examples">
              {[
                data.client && "Client n° " + data.client.idClient,
                data.car && data.city + " · véhicule n° " + data.car.idVehicule,
                data.contract && "Contrat n° " + data.contract.idContrat,
                data.payment && "Paiement n° " + data.payment.idPaiement,
              ]
                .filter(Boolean)
                .map((t) => (
                  <span key={t}>{t}</span>
                ))}
            </div>
            <p>
              Exemples issus de la base connectée. Ouvrez une opération, puis
              utilisez « Try it out » et « Execute ». Les écritures modifient la
              base après confirmation.
            </p>
            {(!data.client ||
              !data.car ||
              !data.payment ||
              !data.contract ||
              !!data.problems.length) && (
              <p>
                Certains exemples manquent. Complétez les champs à la main ou
                rechargez après avoir vérifié les données et la connexion.
              </p>
            )}
            {error ? (
              <p role="alert">
                Swagger UI indisponible. Vérifiez la ressource
                /api/swagger-ui/swagger-ui-bundle.js.
              </p>
            ) : (
              <iframe
                title="Swagger UI"
                srcDoc={frame}
                onLoad={(e) => {
                  const ui = (e.currentTarget.contentWindow as SwaggerFrame)
                    ?.SwaggerUIBundle;
                  if (!ui) {
                    setError(true);
                    return;
                  }
                  ui({
                    dom_id: "#swagger-ui",
                    spec: data.spec,
                    validatorUrl: null,
                    deepLinking: false,
                    docExpansion: "list",
                    defaultModelsExpandDepth: -1,
                    filter: true,
                    requestInterceptor: (req: {
                      url: string;
                      method: string;
                    }) => {
                      const url = new URL(req.url, location.origin);
                      if (
                        url.origin !== location.origin ||
                        !url.pathname.startsWith("/api/")
                      )
                        throw Error("Destination externe refusée");
                      if (
                        !["GET", "HEAD"].includes(req.method.toUpperCase()) &&
                        !window.confirm(
                          req.method +
                            " " +
                            url.pathname +
                            " — Confirmer la modification de la base connectée ?",
                        )
                      )
                        throw Error("Requête annulée");
                      return req;
                    },
                  });
                }}
              />
            )}
          </>
        )
      )}
    </article>
  );
}
