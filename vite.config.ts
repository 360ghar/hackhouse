import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  // Node 18 cannot synthesize named ESM exports from this CommonJS package.
  ssr: { noExternal: ["react-helmet-async"] },
  // The SSR cache is under node_modules, outside the root package type scope.
  build: isSsrBuild ? { rollupOptions: { output: { entryFileNames: "[name].mjs" } } } : {},
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
