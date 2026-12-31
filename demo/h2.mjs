import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const url =
  "https://repo.maven.apache.org/maven2/com/h2database/h2/2.4.240/h2-2.4.240.jar";
const sha256 =
  "29b70e427cc1c40cdc376283adbb0cc62853073797bb5fe5761f81fe73d57ce0";

async function driver() {
  const path = resolve(process.env.H2_JAR || "demo/h2.jar");
  const cached = existsSync(path);
  let bytes;
  if (cached) {
    bytes = readFileSync(path);
  } else {
    const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!response.ok)
      throw Error(
        "Téléchargement du pilote H2 impossible (HTTP " +
          response.status +
          ").",
      );
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (createHash("sha256").update(bytes).digest("hex") !== sha256)
    throw Error("Empreinte SHA-256 incorrecte pour le pilote H2 " + path);
  if (!cached) writeFileSync(path, bytes, { flag: "wx" });
  return path;
}

export async function demoArgs(jar, port, state) {
  const db = resolve(state, "demo").replaceAll("\\", "/");
  const init = existsSync(db + ".mv.db") ? "never" : "always";
  return [
    "-Dloader.path=" + (await driver()),
    "-cp",
    jar,
    "org.springframework.boot.loader.launch.PropertiesLauncher",
    "--server.address=127.0.0.1",
    "--server.port=" + port,
    "--spring.datasource.url=jdbc:h2:file:" + db + ";MODE=MySQL",
    "--spring.datasource.driver-class-name=org.h2.Driver",
    "--spring.datasource.username=sa",
    "--spring.datasource.password=",
    "--spring.jpa.hibernate.ddl-auto=update",
    "--spring.jpa.defer-datasource-initialization=true",
    "--spring.sql.init.mode=" + init,
    "--spring.sql.init.data-locations=file:./demo/data.sql",
  ];
}
