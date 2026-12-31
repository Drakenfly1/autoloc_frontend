import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";

// Un seul fichier d'événements filtrés, sans chemin fourni par le navigateur.
export function bootPlugin(origin: string): Plugin {
  const api = new URL(origin);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(api.hostname);
  const file =
    process.env.AUTOLOC_BOOT_FILE ||
    (local && api.port
      ? resolve(
          process.env.AUTOLOC_STATE || "../.autoloc",
          "boot-" + api.port + ".json",
        )
      : undefined);
  function configure(server: PreviewServer | ViteDevServer) {
    server.middlewares.use("/_internal/startup", async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "application/json");
      if (
        req.method !== "GET" ||
        req.headers["sec-fetch-site"] === "cross-site"
      ) {
        res.statusCode = 403;
        res.end("null");
        return;
      }
      try {
        if (!file) throw Error();
        const data = JSON.parse(await readFile(file, "utf8"));
        if (!Array.isArray(data.entries)) throw Error();
        res.end(
          JSON.stringify({
            source: data.source,
            entries: data.entries.slice(-15),
          }),
        );
      } catch {
        res.statusCode = 404;
        res.end("null");
      }
    });
  }
  return {
    name: "autoloc-startup",
    configureServer: configure,
    configurePreviewServer: configure,
  };
}
