// Retenir uniquement les étapes de démarrage, jamais les lignes de log brutes.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { demoArgs } from "./h2.mjs";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const demo = process.argv[2] === "demo";
const port = Number(process.env.DEMO_PORT || 8081);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error("Port invalide");
const dir = resolve(process.env.AUTOLOC_STATE || "../.autoloc");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const file = resolve(dir, "boot-" + port + ".json");
const entries = [];
const source = demo
  ? "H2 · démonstration persistante"
  : "Spring · configuration du serveur";
function record(message, level = "INFO") {
  entries.push({ time: new Date().toISOString(), message, level });
  const temp = file + "." + process.pid;
  writeFileSync(temp, JSON.stringify({ source, entries }), { mode: 0o600 });
  renameSync(temp, file);
}
const patterns = [
  /Starting AutolocApiApplication\b/,
  /Finished Spring Data repository scanning in \d+ ms/,
  /Tomcat initialized with port \d+/,
  /HikariPool-\d+ - Starting\.\.\./,
  /HikariPool-\d+ - Start completed\./,
  /Initialized JPA EntityManagerFactory/,
  /Tomcat started on port \d+/,
  /Started AutolocApiApplication in [0-9.,]+ seconds/,
  /Application run failed|APPLICATION FAILED TO START/,
];
const seen = new Set();
function parse(line) {
  for (const re of patterns) {
    if (seen.has(re)) continue;
    const match = line.match(re);
    if (match) {
      seen.add(re);
      record(match[0], re === patterns.at(-1) ? "ERROR" : "INFO");
    }
  }
}
const defaultJar = "../autoloc_api/target/autoloc_api-0.0.1-SNAPSHOT.jar";
const jar = resolve(
  process.env.API_JAR ||
    (demo && !existsSync(defaultJar) ? "demo/api.jar" : defaultJar),
);
let args;
try {
  if (!existsSync(jar)) {
    throw Error(
      "JAR introuvable (" +
        jar +
        "). Compilez autoloc_api avec mvnw.cmd -DskipTests package sous Windows ou bash mvnw -DskipTests package sous Linux. Définissez API_JAR si nécessaire.",
    );
  }
  if (demo)
    console.log(
      "Démo H2 indépendante. Pour utiliser les données de phpMyAdmin, lancez npm run spring.",
    );
  args = demo
    ? await demoArgs(jar, port, dir)
    : ["-jar", jar, "--server.port=" + port];
} catch (error) {
  record("Préparation du serveur impossible", "ERROR");
  console.error(error.message);
  process.exit(1);
}
record("Lancement du processus Java");
const child = spawn("java", args, { stdio: ["ignore", "pipe", "pipe"] });
for (const stream of [child.stdout, child.stderr]) {
  stream.pipe(stream === child.stdout ? process.stdout : process.stderr);
  createInterface({ input: stream }).on("line", parse);
}
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => child.kill(signal));
child.on("error", (error) => {
  console.error(
    "Impossible de lancer Java. Vérifiez votre JDK et le PATH.",
    error.message,
  );
  record("Échec du lancement", "ERROR");
  process.exitCode = 1;
});
child.on("close", (code) => {
  record("Processus arrêté", code ? "ERROR" : "INFO");
  process.exitCode = code ?? 0;
});
