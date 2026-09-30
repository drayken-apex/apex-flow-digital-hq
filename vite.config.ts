import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

// Both deployment targets use the same checked-in application and routes.
export default defineConfig(({ command }) => ({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
  },
  plugins: [
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    ...(command === "build" ? nitro({
      preset: process.env.NITRO_PRESET || "node_server",
      compatibilityDate: "2026-09-30",
      cloudflare: { nodeCompat: true, deployConfig: true },
    }) : []),
    react(),
  ],
  server: { host: "127.0.0.1", port: 8080 },
}));
