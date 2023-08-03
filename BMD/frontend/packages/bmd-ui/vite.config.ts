import { defineConfig } from "vite"
// import react from "@vitejs/plugin-react"
import react from "@vitejs/plugin-react-swc"
import path from "path"
import glsl from "vite-plugin-glsl"
import svgr from "vite-plugin-svgr"
import tsconfigPaths from "vite-tsconfig-paths"

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    outDir: path.resolve("../../..", "frontend_ui_dist"),
    emptyOutDir: true,
  },
  plugins: [
    react(),
    tsconfigPaths(),
    glsl({
      include: [
        // Glob pattern, or array of glob patterns to import
        "**/*.glsl",
        "**/*.wgsl",
        "**/*.vert",
        "**/*.frag",
        "**/*.vs",
        "**/*.fs",
      ],
      exclude: undefined, // Glob pattern, or array of glob patterns to ignore
      warnDuplicatedImports: true, // Warn if the same chunk was imported multiple times
      defaultExtension: "glsl", // Shader suffix when no extension is specified
      compress: false, // Compress output shader code
      watch: true, // Recompile shader on change
      root: "/", // Directory for root imports
    }),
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
