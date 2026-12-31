export const categories = {
  CITADINE: "Citadine",
  BERLINE: "Berline",
  SUV: "SUV",
  UTILITAIRE: "Utilitaire",
};
export type Category = keyof typeof categories;
export const types = Object.keys(categories) as Category[];
export type Query = {
  ville: string;
  categorie: Category;
  debut: string;
  fin: string;
};
export type Vehicle = {
  statut: string;
  idVehicule: number;
  immatriculation: string;
  marque: string;
  modele: string;
  categorie: Category;
  tarifJournalier: number;
  idAgence: number;
};
export type Booking = {
  idReservation: number;
  dateDebut: string;
  dateFin: string;
  idClient: number;
  idVehicule: number;
  statut: string;
  idContrat: number | null;
};
export type Contract = {
  idContrat: number;
  montantTotal: number;
  dateSignature: string;
  valide: boolean;
};
export type Payment = {
  idPaiement: number;
  montant: number;
  datePaiement: string;
  modePaiement: string;
  idContrat: number | null;
};
export type Revenue = {
  idAgence: number;
  nom: string;
  chiffreAffaires: number;
};
export type Client = {
  idClient: number;
  nom: string;
  prenom: string;
  nombreReservations: number;
};
export type Entry = { action: string; date: string };
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem("al." + key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem("al." + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function log(action: string) {
  const entries = read<Entry[]>("events", []);
  if (
    !save("events", [
      { action, date: new Date().toISOString() },
      ...(Array.isArray(entries) ? entries.slice(0, 99) : []),
    ])
  )
    console.warn("Journal local indisponible");
}
export const money = (n: number) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: 3 }) + " DT";
export const formatDate = (iso: string) =>
  new Date(iso + "T12:00").toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
export function day(offset = 0) {
  const date = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Africa/Tunis",
  });
  return new Date(Date.parse(date) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
const catalogueRoutes = new Set([
  "agences",
  "reservations",
  "clients",
  "employes",
  "equipements",
  "maintenances",
  "vehicules",
  "vehicules/disponibles",
]);
export function missingRoute(path: string) {
  return (
    "Route GET /api/" +
    path +
    " introuvable. Mettez à jour autoloc_api, recompilez et redémarrez Spring. Vérifiez aussi la cible API_ORIGIN de Vite."
  );
}
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(20000),
  }).catch(() => {
    throw Error(
      "Connexion impossible. Vérifiez le service AutoLoc avant de réessayer.",
    );
  });
  if (response.status === 204) return undefined as T;
  const json = await response.json().catch(() => null);
  const route = path.split("?")[0];
  if (
    method === "GET" &&
    catalogueRoutes.has(route) &&
    (response.status === 404 ||
      (!response.ok && json?.message?.startsWith?.("No static resource")))
  )
    throw Error(missingRoute(route));
  if (!response.ok || json === null)
    throw Error(
      json?.message ||
        "Service indisponible. Vérifiez la connexion à AutoLoc et réessayez.",
    );
  return json;
}
export const available = (q: Query) =>
  api<Vehicle[]>(
    "autoloc/jpql/vehicules-disponibles?" + new URLSearchParams(q),
  );
export type Agency = {
  idAgence: number;
  nom: string;
  ville: string;
  adresse: string;
  telephone: string;
};
