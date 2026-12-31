import { bootPlugin } from "./boot-plugin.ts";
import { defineConfig } from "vite";
const proxy = {
  "/api": {
    target: process.env.API_ORIGIN || "http://127.0.0.1:8081",
    changeOrigin: true,
  },
};
export default defineConfig({
  plugins: [bootPlugin(proxy["/api"].target)],
  server: { proxy },
  preview: { proxy },
  build: {
    rolldownOptions: {
      onLog(level, log, handler) {
        // La SPA ne crée pas de composants serveur React.
        if (
          log.code === "MODULE_LEVEL_DIRECTIVE" &&
          log.message.includes("use client")
        )
          return;
        handler(level, log);
      },
    },
  },
});
