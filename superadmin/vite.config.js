import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ command }) => ({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [viteReact(), tailwindcss()],
  server: {
    port: 5174, // separate dev port from the school admin panel (5173)
    strictPort: true,
  },
  // Hardening: never let the development JSX transform (jsxDEV) leak into a
  // production bundle. React 19's production `react/jsx-dev-runtime` exports
  // jsxDEV as `undefined`, so any jsxDEV call in a prod bundle crashes with
  // "(0, jsxDEV) is not a function". These overrides make that impossible
  // even if NODE_ENV gets misconfigured in the build environment.
  ...(command === "build"
    ? {
        esbuild: {
          jsx: "automatic",
          jsxDev: false,
        },
        define: {
          "process.env.NODE_ENV": JSON.stringify("production"),
        },
      }
    : {}),
}));
