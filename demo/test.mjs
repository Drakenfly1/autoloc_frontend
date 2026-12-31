import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { createServer } from "vite";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { createWriteStream } from "node:fs";

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer as createTcpServer } from "node:net";
const guard = createTcpServer().listen(18081, "127.0.0.1");
await once(guard, "listening");
guard.close();
await once(guard, "close");
const state = await mkdtemp(join(tmpdir(), "AutoLoc projet test "));
process.env.API_ORIGIN = "http://127.0.0.1:18081";
process.env.AUTOLOC_STATE = state;
delete process.env.AUTOLOC_BOOT_FILE;
function launch() {
  const backend = spawn(process.execPath, ["demo/launch.mjs", "demo"], {
    env: { ...process.env, DEMO_PORT: "18081" },
  });
  const logs = createWriteStream("demo/test.log", { flags: "a" });
  backend.stdout.pipe(logs);
  backend.stderr.pipe(logs, { end: false });
  return backend;
}
let backend = launch();
const server = await createServer({
  logLevel: "silent",
  cacheDir: "node_modules/.vite-test",
  server: {
    host: "127.0.0.1",
    port: 15173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:18081" },
  },
});
let browser;
async function ready() {
  for (let i = 0; i < 90; i++) {
    if (backend.exitCode !== null || i === 89)
      throw Error("Démarrage impossible, voir demo/test.log");
    if (
      await fetch("http://127.0.0.1:18081/api/contrats")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await delay(500);
  }
}
try {
  await ready();
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const page = await browser.newPage({
    locale: "fr-FR",
    viewport: { width: 1380, height: 880 },
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (res) => {
    if (res.url().includes("/api/"))
      console.log(res.status(), new URL(res.url()).pathname);
  });
  const click = (name) => page.getByText(name, { exact: true }).first().click();
  const fill = (name, value) =>
    page.locator('[name="' + name + '"]').fill(value);
  const see = (t) => page.getByText(t, { exact: true }).first().waitFor();
  await page.goto("http://127.0.0.1:15173/");
  await page.locator(".listing").first().waitFor();
  await click("Tout le catalogue");
  await page.locator(".listing a").first().click();
  await page.locator(".carDetail").waitFor();
  assert.match(page.url(), /vehicules\/1$/);
  await page.reload();
  await page.locator(".carDetail").waitFor();
  await click("Accueil");
  await click("Rechercher");
  await page.locator(".result").first().waitFor();
  const [start, end] = await page
    .locator("[type=date]")
    .evaluateAll((fields) => fields.map((f) => f.value));
  await click("Réserver");
  await fill("idClient", "9999");
  await click("Réserver avec contrat");
  await page.getByRole("alert").waitFor();
  await fill("idClient", "1");
  await delay(350);
  if (process.env.CAPTURE)
    await page.screenshot({ path: "docs/reservation.png" });
  await click("Réserver avec contrat");
  await see("Demande enregistrée");
  await click("Terminer");
  await page.locator(".result").waitFor();
  assert.equal(await page.locator(".result").count(), 1);
  const conflict = await page.request.post(
    "http://127.0.0.1:15173/api/reservations/avec-contrat",
    {
      data: {
        idClient: 1,
        idVehicule: 1,
        dateDebut: end,
        dateFin: end,
        dateSignature: start,
        statut: "EN_ATTENTE",
      },
    },
  );
  assert.equal(conflict.status(), 400);
  // Simuler une API antérieure aux routes du catalogue.
  const missing = (route) =>
    route.fulfill({
      status: 404,
      json: {
        message:
          "No static resource " +
          new URL(route.request().url()).pathname.split("/").at(-1) +
          ".",
      },
    });
  await page.route("**/api/reservations", missing);
  await page.route("**/api/agences", missing);
  await click("Tableau de bord");
  await see("Tunis Centre");
  await see("API incomplète");
  await page
    .getByRole("alert")
    .filter({ hasText: "GET /api/reservations introuvable" })
    .waitFor();
  await page.unroute("**/api/reservations", missing);
  await page.unroute("**/api/agences", missing);
  await click("Réessayer");
  await page.getByRole("button", { name: "Actualiser", exact: true }).click();
  await see("API en ligne");
  await page.locator(".p1 button").first().waitFor();
  assert.equal(await page.locator(".plot button").count(), 7);
  await page.locator(".p1 button").last().click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await click("Aujourd’hui");
  assert.equal(await page.locator(".plot button").count(), 4);
  await click("Le mois");
  assert((await page.locator(".plot button").count()) >= 28);
  await click("Réservations");
  await page.locator("tbody tr").first().click();
  await page.getByRole("dialog").waitFor();
  await click("Fermer la fiche");
  await click("Rechercher par date de fin de location");
  await fill("idClient", "1");
  await fill("idVehicule", "1");
  await fill("debut", start);
  await fill("fin", end);
  await click("Rechercher");
  await see("En attente");
  await page.locator(".side").getByText("Contrats", { exact: true }).click();
  await click("Créer un contrat");
  await fill("montantTotal", "123");
  await click("Créer");
  await see("Contrat n° 9 créé");
  await page
    .locator("tr")
    .filter({ hasText: "#9" })
    .getByTitle("Modifier")
    .click();
  await fill("montantTotal", "124");
  await click("Modifier");
  await see("124 DT");
  await page
    .locator("tr")
    .filter({ hasText: "#9" })
    .getByTitle("Supprimer")
    .click();
  await click("Supprimer");
  await see("Contrat n° 9 supprimé");
  await click("Affecter à une réservation");
  const date = await page.locator("[name=dateSignature]").inputValue();
  const plus = (n) =>
    new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
  await fill("dateDebut", plus(20));
  await fill("dateFin", plus(25));
  await click("Affecter");
  await see("Contrat n° 10 affecté");
  await click("Par numéro");
  await fill("id", "10");
  await click("Rechercher");
  await see("1 320 DT");
  await click("Par client");
  await fill("nom", "Mansour");
  await fill("prenom", "Amel");
  await click("Rechercher");
  await see("#8");
  await click("Échéances");
  await fill("heures", "120");
  await click("Rechercher");
  await see("#7");
  await click("Paiements");
  await see("VIREMENT");
  await click("Par numéro");
  await fill("id", "1");
  await click("Rechercher");
  await see("CARTES");
  await page.locator(".side").getByText("Agences", { exact: true }).click();
  await see("Tunis Centre");
  await click("Agences avec contrat supérieur au montant indiqué");
  await fill("montant", "1000");
  await click("Rechercher");
  await see("Tunis Centre");
  await click("Journal local");
  await page.reload();
  await see("Contrat n° 9 supprimé");
  assert.equal(await page.locator("tbody tr").count(), 5);
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    await click("Vue d’ensemble");
    await see("Tunis Centre");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Journal local");
  }
  await click("Supervision");
  await see("API en ligne");
  await page.getByText(/Started AutolocApiApplication in/).waitFor();
  await click("Tester maintenant");
  await see("HTTP 200");
  backend.kill();
  await once(backend, "exit");
  await click("Tester maintenant");
  await see("API indisponible");
  await see("Processus arrêté");
  backend = launch();
  await ready();
  await click("Tester maintenant");
  await see("API en ligne");
  await see("Lecture des agences réussie");
  console.log("Arrêt et reconnexion validés");
  const saved = await fetch(process.env.API_ORIGIN + "/api/contrats/10").then(
    (r) => r.json(),
  );
  assert.equal(saved.montantTotal, 1320);
  await click("Swagger UI");
  const frame = page.frameLocator("iframe");
  const op = frame
    .locator(".opblock-get")
    .filter({ hasText: "/contrats/{id}" })
    .first();
  await op.locator(".opblock-summary-control").click();
  await op.locator(".try-out__btn").click();
  const example = await op.locator("input").first().inputValue();
  assert.ok(example);
  await op.locator(".execute").click();
  await op.locator(".live-responses-table").waitFor();
  assert.match(await op.locator(".live-responses-table").innerText(), /200/);
  assert.match(
    await op.locator(".live-responses-table").innerText(),
    new RegExp('"idContrat": ' + example),
  );
  const post = frame
    .locator(".opblock-post")
    .filter({ hasText: "/reservations/avec-contrat" });
  await post.locator(".opblock-summary-control").click();
  await post.locator(".try-out__btn").click();
  const body = JSON.parse(await post.locator("textarea").inputValue());
  const free = await page.request.get(
    "http://127.0.0.1:15173/api/vehicules/disponibles",
    { params: { debut: body.dateDebut, fin: body.dateFin } },
  );
  assert.ok((await free.json()).some((v) => v.idVehicule === body.idVehicule));
  assert.equal(body.idClient, 1);
  let confirmed = false;
  page.once("dialog", async (dialog) => {
    confirmed = dialog.message().includes("Confirmer la modification");
    await dialog.dismiss();
  });
  let wrote = false;
  page.on("request", (req) => {
    if (req.method() === "POST") wrote = true;
  });
  await post.locator(".execute").click();
  await delay(500);
  assert(confirmed && !wrote, "L’annulation doit bloquer la requête");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  console.log("Persistance et Swagger UI validés");
  assert.deepEqual(errors, []);
  console.log("Parcours AutoLoc validé");
} finally {
  await browser?.close();
  await server.close();
  if (backend.exitCode === null && backend.signalCode === null) {
    backend.kill();
    await once(backend, "exit");
  }
  await rm(state, { recursive: true, force: true });
}
