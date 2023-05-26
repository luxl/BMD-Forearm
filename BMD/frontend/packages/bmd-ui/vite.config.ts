import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import glsl from "vite-plugin-glsl"
import svgr from "vite-plugin-svgr"
import tsconfigPaths from "vite-tsconfig-paths";

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    outDir: path.resolve("../../..", "wwwroot"),
    emptyOutDir: true,
  },
  plugins: [
    react(),
    tsconfigPaths(),
    svgr({
      exportAsDefault: true,
      svgrOptions: {
        plugins: ["@svgr/plugin-svgo", "@svgr/plugin-jsx"],
        svgo: true,
        svgoConfig: {
          plugins: ["preset-default", "prefixIds"],
        },
      },
    }),
  ],
})
