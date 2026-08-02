import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    tanstackStart({
      // Redirect TanStack Start's bundled server entry to src/server.js (our SSR error wrapper).
      server: { entry: "server" },
      // Plain JS project: force the router plugin to generate the route tree as .js (no TS).
      router: {
        generatedRouteTree: "./src/routeTree.gen.js",
        disableTypes: true,
      },
    }),
    viteReact(),
    tailwindcss(),
  ],
});
