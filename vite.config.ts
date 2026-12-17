// import { defineConfig,loadEnv } from "vite";
import {standardServer} from "./scripts/standard-server.mjs";
// import react from "@vitejs/plugin-react";
// import path from "path";
// import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

// export default defineConfig({
//   plugins: [
//     react(),
//     runtimeErrorOverlay(),
//     ...(process.env.NODE_ENV !== "production" &&
//     process.env.REPL_ID !== undefined
//       ? [
//           await import("@replit/vite-plugin-cartographer").then((m) =>
//             m.cartographer(),
//           ),
//         ]
//       : []),
//   ],
//   resolve: {
//     alias: {
//       "@": path.resolve(import.meta.dirname, "client", "src"),
//       "@shared": path.resolve(import.meta.dirname, "shared"),
//       "@assets": path.resolve(import.meta.dirname, "attached_assets"),
//     },
//   },
//   root: path.resolve(import.meta.dirname, "client"),
//   build: {
//     outDir: path.resolve(import.meta.dirname, "dist/public"),
//     emptyOutDir: true,
//   },
//   server: {
//     fs: {
//       strict: true,
//       deny: normal?["**/.*","**/*.key","**/*.pem","**/*.pfx","**/*.p12"]:["**/.*"],
//     },
//   },
// });
import { defineConfig,loadEnv } from "vite";
import {standardServer} from "./scripts/standard-server.mjs";
import react from "@vitejs/plugin-react";
import path from "path";

// Helper: try importing optional plugins only in dev
const getDevPlugins = async () => {
  const plugins = [];
  if (process.env.NODE_ENV !== "production" && process.env.REPL_ID) {
    try {
      const { default: runtimeErrorOverlay } = await import(
        "@replit/vite-plugin-runtime-error-modal"
      );
      plugins.push(runtimeErrorOverlay());

      const { cartographer } = await import(
        "@replit/vite-plugin-cartographer"
      );
      plugins.push(cartographer());
    } catch {
      // ignore if plugin not available (like in Vercel)
    }
  }
  return plugins;
};

export default defineConfig(async ({mode,command}) => {
  const normal=mode==="standard";
  const env={...loadEnv(mode,process.cwd(),""),...process.env};
  return {
    ...(normal?{define:{"import.meta.env.VITE_B04_SESSION_API":JSON.stringify("1"),"import.meta.env.VITE_B15_STANDARD":JSON.stringify("1"),"import.meta.env.VITE_B11_DEMO":JSON.stringify("0"),"import.meta.env.VITE_B14_STAGING":JSON.stringify("0")}}:{}),
    plugins: [
      react(),
      ...(await getDevPlugins()), // ✅ only load dev plugins locally
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "client", "src"),
        "@shared": path.resolve(__dirname, "shared"),
        "@assets": path.resolve(__dirname, "attached_assets"),
      },
    },
    root: path.resolve(__dirname, "client"),
    build: {
      outDir: path.resolve(__dirname, "dist"),
      emptyOutDir: true,
    },
    server: {
      ...(normal&&command==="serve"?standardServer(env):{}),
      fs: {
        strict: true,
        deny: normal?["**/.*","**/*.key","**/*.pem","**/*.pfx","**/*.p12"]:["**/.*"],
      },
    },
  };
});
