import {
  api,
  day,
  type Client,
  type Contract,
  type Payment,
  type Vehicle,
} from "./api";

const summaries: Record<string, string> = {
  "get /vehicules": "Consulter le parc",
  "get /vehicules/disponibles":
    "Voir les voitures libres aujourd’hui ou sur une période",
  "get /vehicules/{id}": "Consulter un véhicule",
  "get /agences": "Lister les agences",
  "get /equipements": "Lister les équipements",
  "get /employes": "Lister les employés",
  "get /maintenances": "Lister les maintenances",
  "get /clients": "Consulter l’annuaire des clients",
  "get /reservations": "Lister les réservations",
  "get /contrats/{id}": "Consulter un contrat",
  "put /contrats/{id}": "Modifier un contrat",
  "delete /contrats/{id}": "Supprimer un contrat",
  "get /contrats": "Lister les contrats",
  "post /contrats": "Créer un contrat",
  "post /contrats/affecter-reservation":
    "Associer un contrat à une réservation unique",
  "post /reservations/avec-contrat": "Réserver et générer un contrat",
  "get /paiements": "Lister les paiements",
  "get /paiements/{id}": "Consulter un paiement",
  "get /autoloc/keyword/reservations":
    "Retrouver des réservations par date de fin",
  "get /autoloc/keyword/contrats-client": "Rechercher par nom et prénom",
  "get /autoloc/keyword/agences": "Filtrer les agences par montant",
  "get /autoloc/jpql/vehicules-disponibles": "Vérifier les disponibilités",
  "get /autoloc/jpql/top-clients": "Classer les clients par réservations",
  "get /autoloc/jpql/contrats-echeance": "Consulter les prochaines échéances",
  "get /autoloc/jpql/chiffre-affaires":
    "Ventiler le chiffre d’affaires par agence",
};
const groups: Record<string, string> = {
  vehicules: "Véhicules",
  agences: "Agences",
  equipements: "Équipements",
  employes: "Employés",
  maintenances: "Maintenances",
  clients: "Clients",
  contrats: "Contrats",
  paiements: "Paiements",
  reservations: "Réservations",
  autoloc: "Recherche et statistiques",
};

type Param = { name: string; example?: unknown };
type Operation = {
  tags?: string[];
  parameters?: Param[];
  requestBody?: { content: Record<string, { example?: unknown }> };
  summary?: string;
};
type Spec = {
  openapi: string;
  info: { title: string; version: string };
  servers: { url: string }[];
  paths: Record<string, Record<string, Operation>>;
};
type Agency = { ville: string; idAgence: number };

async function sampleCar(agencies: Agency[]) {
  const debut = day(1),
    fin = day(3);
  const cars = await api<Vehicle[]>(
    "vehicules/disponibles?" + new URLSearchParams({ debut, fin }),
  );
  const car = cars[0];
  if (car)
    return {
      car,
      query: {
        ville: agencies.find((a) => a.idAgence === car.idAgence)?.ville,
        categorie: car.categorie,
        debut,
        fin,
      },
    };
}
export async function documentation() {
  const spec = await api<Spec>("v3/api-docs");
  if (!spec.openapi || !spec.paths)
    throw Error("Le document OpenAPI est indisponible.");
  const problems: string[] = [];
  async function sample<T>(path: string) {
    try {
      return await api<T[]>(path);
    } catch {
      problems.push(path);
      return [];
    }
  }
  const [contracts, payments, clients, agencies] = await Promise.all([
    sample<Contract>("contrats"),
    sample<Payment>("paiements"),
    sample<Client>("autoloc/jpql/top-clients"),
    sample<Agency>("agences"),
  ]);
  const match = await sampleCar(agencies).catch(() => {
    problems.push("véhicules");
    return undefined;
  });
  const client = clients[0],
    contract = contracts[0],
    payment = payments[0];
  const car: Vehicle | undefined = match?.car;
  const dates = { dateDebut: day(1), dateFin: day(3), dateSignature: day() };
  const params: Record<string, unknown> = {
    nom: client?.nom,
    prenom: client?.prenom,
    idClient: client?.idClient,
    idVehicule: car?.idVehicule,
    heures: 72,
    montant: 0,
    debut: day(1),
    fin: day(3),
    ...match?.query,
    ...dates,
  };
  spec.info.title = "AutoLoc · Spring Boot";
  spec.servers = [{ url: location.origin + "/api" }];
  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!["get", "put", "post", "delete", "patch"].includes(method)) continue;
      operation.summary = summaries[method + " " + path] ?? operation.summary;
      const group = groups[path.split("/")[1]];
      if (group) operation.tags = [group];
      for (const parameter of operation.parameters ?? []) {
        const value =
          parameter.name === "id"
            ? path.startsWith("/paiements")
              ? payment?.idPaiement
              : path.startsWith("/vehicules")
                ? car?.idVehicule
                : contract?.idContrat
            : params[parameter.name];
        if (value != null) parameter.example = value;
      }
      const json = operation.requestBody?.content["application/json"];
      if (!json) continue;
      if (path === "/reservations/avec-contrat" && client && car)
        json.example = {
          ...dates,
          statut: "EN_ATTENTE",
          idClient: client.idClient,
          idVehicule: car.idVehicule,
        };
      if (path.startsWith("/contrats") && contract)
        json.example = {
          dateSignature: method === "put" ? contract.dateSignature : day(),
          montantTotal: contract.montantTotal,
          valide: method === "put" && contract.valide,
        };
    }
  }
  return {
    spec,
    client,
    contract,
    payment,
    car,
    problems,
    city: match?.query.ville,
  };
}
