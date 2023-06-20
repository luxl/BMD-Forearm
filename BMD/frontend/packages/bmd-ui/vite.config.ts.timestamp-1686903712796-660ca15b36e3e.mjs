// vite.config.ts
import { defineConfig } from "file:///C:/juice/project/BMD/BMD/frontend/node_modules/vite/dist/node/index.js";
import react from "file:///C:/juice/project/BMD/BMD/frontend/node_modules/@vitejs/plugin-react/dist/index.mjs";
import path from "path";
import glsl from "file:///C:/juice/project/BMD/BMD/frontend/node_modules/vite-plugin-glsl/src/index.js";
import svgr from "file:///C:/juice/project/BMD/BMD/frontend/node_modules/vite-plugin-svgr/dist/index.js";
import tsconfigPaths from "file:///C:/juice/project/BMD/BMD/frontend/node_modules/vite-tsconfig-paths/dist/index.mjs";
var vite_config_default = defineConfig({
  build: {
    outDir: path.resolve("../../..", "wwwroot"),
    emptyOutDir: true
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
        "**/*.fs"
      ],
      exclude: void 0,
      // Glob pattern, or array of glob patterns to ignore
      warnDuplicatedImports: true,
      // Warn if the same chunk was imported multiple times
      defaultExtension: "glsl",
      // Shader suffix when no extension is specified
      compress: false,
      // Compress output shader code
      watch: true,
      // Recompile shader on change
      root: "/"
      // Directory for root imports
    }),
    svgr({
      exportAsDefault: true,
      svgrOptions: {
        plugins: ["@svgr/plugin-svgo", "@svgr/plugin-jsx"],
        svgo: true,
        svgoConfig: {
          plugins: ["preset-default", "prefixIds"]
        }
      }
    })
  ]
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJDOlxcXFxqdWljZVxcXFxwcm9qZWN0XFxcXEJNRFxcXFxCTURcXFxcZnJvbnRlbmRcXFxccGFja2FnZXNcXFxcYm1kLXVpXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJDOlxcXFxqdWljZVxcXFxwcm9qZWN0XFxcXEJNRFxcXFxCTURcXFxcZnJvbnRlbmRcXFxccGFja2FnZXNcXFxcYm1kLXVpXFxcXHZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9DOi9qdWljZS9wcm9qZWN0L0JNRC9CTUQvZnJvbnRlbmQvcGFja2FnZXMvYm1kLXVpL3ZpdGUuY29uZmlnLnRzXCI7aW1wb3J0IHsgZGVmaW5lQ29uZmlnIH0gZnJvbSAndml0ZSdcclxuaW1wb3J0IHJlYWN0IGZyb20gJ0B2aXRlanMvcGx1Z2luLXJlYWN0J1xyXG5pbXBvcnQgcGF0aCBmcm9tICdwYXRoJ1xyXG5pbXBvcnQgZ2xzbCBmcm9tIFwidml0ZS1wbHVnaW4tZ2xzbFwiXHJcbmltcG9ydCBzdmdyIGZyb20gXCJ2aXRlLXBsdWdpbi1zdmdyXCJcclxuaW1wb3J0IHRzY29uZmlnUGF0aHMgZnJvbSBcInZpdGUtdHNjb25maWctcGF0aHNcIjtcclxuXHJcbi8vIGh0dHBzOi8vdml0ZWpzLmRldi9jb25maWcvXHJcbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZyh7XHJcbiAgYnVpbGQ6IHtcclxuICAgIG91dERpcjogcGF0aC5yZXNvbHZlKFwiLi4vLi4vLi5cIiwgXCJ3d3dyb290XCIpLFxyXG4gICAgZW1wdHlPdXREaXI6IHRydWUsXHJcbiAgfSxcclxuICBwbHVnaW5zOiBbXHJcbiAgICByZWFjdCgpLFxyXG4gICAgdHNjb25maWdQYXRocygpLFxyXG4gICAgZ2xzbCh7XHJcbiAgICAgIGluY2x1ZGU6IFtcclxuICAgICAgICAvLyBHbG9iIHBhdHRlcm4sIG9yIGFycmF5IG9mIGdsb2IgcGF0dGVybnMgdG8gaW1wb3J0XHJcbiAgICAgICAgXCIqKi8qLmdsc2xcIixcclxuICAgICAgICBcIioqLyoud2dzbFwiLFxyXG4gICAgICAgIFwiKiovKi52ZXJ0XCIsXHJcbiAgICAgICAgXCIqKi8qLmZyYWdcIixcclxuICAgICAgICBcIioqLyoudnNcIixcclxuICAgICAgICBcIioqLyouZnNcIixcclxuICAgICAgXSxcclxuICAgICAgZXhjbHVkZTogdW5kZWZpbmVkLCAvLyBHbG9iIHBhdHRlcm4sIG9yIGFycmF5IG9mIGdsb2IgcGF0dGVybnMgdG8gaWdub3JlXHJcbiAgICAgIHdhcm5EdXBsaWNhdGVkSW1wb3J0czogdHJ1ZSwgLy8gV2FybiBpZiB0aGUgc2FtZSBjaHVuayB3YXMgaW1wb3J0ZWQgbXVsdGlwbGUgdGltZXNcclxuICAgICAgZGVmYXVsdEV4dGVuc2lvbjogXCJnbHNsXCIsIC8vIFNoYWRlciBzdWZmaXggd2hlbiBubyBleHRlbnNpb24gaXMgc3BlY2lmaWVkXHJcbiAgICAgIGNvbXByZXNzOiBmYWxzZSwgLy8gQ29tcHJlc3Mgb3V0cHV0IHNoYWRlciBjb2RlXHJcbiAgICAgIHdhdGNoOiB0cnVlLCAvLyBSZWNvbXBpbGUgc2hhZGVyIG9uIGNoYW5nZVxyXG4gICAgICByb290OiBcIi9cIiwgLy8gRGlyZWN0b3J5IGZvciByb290IGltcG9ydHNcclxuICAgIH0pLFxyXG4gICAgc3Zncih7XHJcbiAgICAgIGV4cG9ydEFzRGVmYXVsdDogdHJ1ZSxcclxuICAgICAgc3Znck9wdGlvbnM6IHtcclxuICAgICAgICBwbHVnaW5zOiBbXCJAc3Znci9wbHVnaW4tc3Znb1wiLCBcIkBzdmdyL3BsdWdpbi1qc3hcIl0sXHJcbiAgICAgICAgc3ZnbzogdHJ1ZSxcclxuICAgICAgICBzdmdvQ29uZmlnOiB7XHJcbiAgICAgICAgICBwbHVnaW5zOiBbXCJwcmVzZXQtZGVmYXVsdFwiLCBcInByZWZpeElkc1wiXSxcclxuICAgICAgICB9LFxyXG4gICAgICB9LFxyXG4gICAgfSksXHJcbiAgXSxcclxufSlcclxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFxVixTQUFTLG9CQUFvQjtBQUNsWCxPQUFPLFdBQVc7QUFDbEIsT0FBTyxVQUFVO0FBQ2pCLE9BQU8sVUFBVTtBQUNqQixPQUFPLFVBQVU7QUFDakIsT0FBTyxtQkFBbUI7QUFHMUIsSUFBTyxzQkFBUSxhQUFhO0FBQUEsRUFDMUIsT0FBTztBQUFBLElBQ0wsUUFBUSxLQUFLLFFBQVEsWUFBWSxTQUFTO0FBQUEsSUFDMUMsYUFBYTtBQUFBLEVBQ2Y7QUFBQSxFQUNBLFNBQVM7QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLGNBQWM7QUFBQSxJQUNkLEtBQUs7QUFBQSxNQUNILFNBQVM7QUFBQTtBQUFBLFFBRVA7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFNBQVM7QUFBQTtBQUFBLE1BQ1QsdUJBQXVCO0FBQUE7QUFBQSxNQUN2QixrQkFBa0I7QUFBQTtBQUFBLE1BQ2xCLFVBQVU7QUFBQTtBQUFBLE1BQ1YsT0FBTztBQUFBO0FBQUEsTUFDUCxNQUFNO0FBQUE7QUFBQSxJQUNSLENBQUM7QUFBQSxJQUNELEtBQUs7QUFBQSxNQUNILGlCQUFpQjtBQUFBLE1BQ2pCLGFBQWE7QUFBQSxRQUNYLFNBQVMsQ0FBQyxxQkFBcUIsa0JBQWtCO0FBQUEsUUFDakQsTUFBTTtBQUFBLFFBQ04sWUFBWTtBQUFBLFVBQ1YsU0FBUyxDQUFDLGtCQUFrQixXQUFXO0FBQUEsUUFDekM7QUFBQSxNQUNGO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUNGLENBQUM7IiwKICAibmFtZXMiOiBbXQp9Cg==
