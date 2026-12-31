import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { createServer } from "vite";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { createWriteStream } from "node:fs";

import { createServer as createTcpServer } from "node:net";
const guard = createTcpServer().listen(18081, "127.0.0.1");
await once(guard, "listening");
guard.close();
await once(guard, "close");
const backend = spawn("bash", ["demo/start.sh"], {
  env: { ...process.env, DEMO_PORT: "18081" },
});
const logs = createWriteStream("demo/test.log");
backend.stdout.pipe(logs);
backend.stderr.pipe(logs, { end: false });
const server = await createServer({
  configFile: false,
  cacheDir: "node_modules/.vite-test",
  server: {
    host: "127.0.0.1",
    port: 15173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:18081" },
  },
});
let browser;
try {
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
  await click("Rechercher");
  await see("Volkswagen Polo");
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
  await click("Tableau de bord");
  await see("Tunis Centre");
  await click("Réservations");
  await fill("idClient", "1");
  await fill("idVehicule", "1");
  await fill("debut", start);
  await fill("fin", end);
  await click("Rechercher");
  await see("EN ATTENTE");
  await click("Contrats");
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
  await click("Agences");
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
  assert.deepEqual(errors, []);
  console.log("Parcours AutoLoc validé");
} finally {
  await browser?.close();
  await server.close();
  if (backend.exitCode === null && backend.signalCode === null) {
    backend.kill();
    await once(backend, "exit");
  }
}
