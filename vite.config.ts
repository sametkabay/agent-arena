import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { load as loadYaml } from "js-yaml";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { IncomingMessage, ServerResponse } from "node:http";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

interface DevYaml {
  dev?: {
    port?: number;
    ollamaProxy?: string;
    localLlmFallback?: string;
  };
}

const appYaml = loadYaml(
  fs.readFileSync(path.resolve(rootDir, "agent-arena.yaml"), "utf8"),
) as DevYaml;

const DEV_PORT = appYaml.dev?.port ?? 5174;
const OLLAMA_PROXY = appYaml.dev?.ollamaProxy ?? "http://127.0.0.1:11434";
const LOCAL_LLM_FALLBACK = appYaml.dev?.localLlmFallback ?? "http://127.0.0.1:3100";

function yamlPlugin(): Plugin {
  return {
    name: "yaml-import",
    transform(src, id) {
      const file = id.split("?")[0] ?? id;
      if (!file.endsWith(".yaml") && !file.endsWith(".yml")) return null;
      const data = loadYaml(src);
      return {
        code: `export default ${JSON.stringify(data)};`,
        map: null,
      };
    },
  };
}

/** /local-llm/<host>/<port>/... → http://host:port/... (DEV streaming-friendly proxy). */
function localLlmTarget(req: IncomingMessage): string {
  const url = req.url ?? "";
  const m = url.match(/^\/local-llm\/([^/]+)\/(\d+)/);
  if (!m) return LOCAL_LLM_FALLBACK;
  return `http://${m[1]}:${m[2]}`;
}

/**
 * Serve pack/character GLBs from disk on every request.
 * Vite's SPA fallback returns index.html for files added after startup when
 * `server.watch.ignored` covers glb/gltf files (Windows EBUSY workaround).
 */
function servePackAssets(base: string): Plugin {
  const basePrefix = base.replace(/\/$/, "");
  const servedRoots = [
    path.resolve(rootDir, "public", "assets", "packs"),
    path.resolve(rootDir, "public", "assets", "characters"),
  ];
  return {
    name: "serve-pack-assets",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let raw = req.url?.split("?")[0] ?? "";
        if (basePrefix && raw.startsWith(basePrefix + "/")) {
          raw = raw.slice(basePrefix.length);
        }
        if (
          !raw.startsWith("/assets/packs/") &&
          !raw.startsWith("/assets/characters/")
        ) {
          next();
          return;
        }
        const rel = decodeURIComponent(raw.replace(/^\/+/, ""));
        const filePath = path.resolve(rootDir, "public", rel);
        const allowed = servedRoots.some(
          (root) =>
            filePath === root || filePath.startsWith(root + path.sep),
        );
        if (!allowed) {
          next();
          return;
        }
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          next();
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const type =
          ext === ".glb"
            ? "model/gltf-binary"
            : ext === ".gltf"
              ? "model/gltf+json"
              : "application/octet-stream";
        res.statusCode = 200;
        res.setHeader("Content-Type", type);
        res.setHeader("Cache-Control", "no-cache");
        fs.createReadStream(filePath).pipe(res as ServerResponse);
      });
    },
  };
}

export default defineConfig(({ command }) => {
  // Dev serves at `/`. Production keeps `/agent-arena/` for GitHub Pages.
  const base = command === "build" ? "/agent-arena/" : "/";

  return {
    base,
    plugins: [
      react(),
      yamlPlugin(),
      servePackAssets(base),
      VitePWA({
        registerType: "prompt",
        // App code registers via `virtual:pwa-register` so the update banner can prompt.
        injectRegister: false,
        strategies: "generateSW",
        filename: "sw.js",
        manifestFilename: "manifest.webmanifest",
        includeAssets: [
          "favicon.svg",
          "icons/icon-192.png",
          "icons/icon-512.png",
          "icons/icon-maskable-512.png",
          "icons/apple-touch-icon.png",
        ],
        manifest: {
          name: "Agent Arena",
          short_name: "Arena",
          description:
            "Open-source, browser-native multi-agent playground. Place LLM characters on a 3D map, watch them live, and chat — no backend.",
          start_url: "./",
          scope: "./",
          display: "standalone",
          background_color: "#f2ede4",
          theme_color: "#7a9e7e",
          icons: [
            { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
            {
              src: "icons/icon-maskable-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        workbox: {
          // Precache the app shell only. Packs / character GLBs (~12.6 MB) stay out of
          // the install-time list and use a bounded same-origin runtime cache below.
          cleanupOutdatedCaches: true,
          // Take control of the first visit so an offline reload can serve the shell.
          // Updates still wait for the prompt (`registerType: "prompt"`); skipWaiting stays off.
          clientsClaim: true,
          navigateFallback: "index.html",
          // Include lazy chunks (js) so offline screens open. Raise the size ceiling so
          // Workbox does not silently drop a large chunk from the precache.
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
          globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,webmanifest}"],
          globIgnores: [
            "**/assets/packs/**",
            "**/assets/characters/**",
            "**/*.{glb,gltf,bin}",
          ],
          // No runtime rules for provider / LLM hosts — never put API responses or keys
          // in Cache Storage. Cross-origin cache is limited to Google Fonts (index.html).
          runtimeCaching: [
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin &&
                /\/assets\/(?:packs|characters)\//.test(url.pathname),
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "arena-glb-runtime",
                expiration: {
                  maxEntries: 48,
                  maxAgeSeconds: 7 * 24 * 60 * 60,
                },
                // Opaque (status 0) responses must not fill the GLB cache.
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "google-fonts-stylesheets",
                expiration: { maxEntries: 4 },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: "CacheFirst",
              options: {
                cacheName: "google-fonts-webfonts",
                expiration: {
                  maxEntries: 16,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        "@": path.resolve(rootDir, "src"),
        "@data": path.resolve(rootDir, "data"),
      },
    },
    server: {
      port: DEV_PORT,
      // Binary GLB packs lock frequently on Windows; don't chokidar-watch them.
      watch: {
        ignored: [
          "**/public/assets/packs/**",
          "**/*.glb",
          "**/*.gltf",
          "**/*.bin",
        ],
      },
      proxy: {
        "/ollama": {
          target: OLLAMA_PROXY,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/ollama/, ""),
        },
        "/local-llm": {
          target: LOCAL_LLM_FALLBACK,
          changeOrigin: true,
          // http-proxy `router` — not in Vite's ProxyOptions typings
          ...({ router: localLlmTarget } as object),
          rewrite: (p) => p.replace(/^\/local-llm\/[^/]+\/\d+/, ""),
          configure: (proxy) => {
            proxy.on("proxyRes", (proxyRes) => {
              // Discourage intermediary buffering of SSE/NDJSON streams.
              proxyRes.headers["cache-control"] = "no-cache, no-transform";
              proxyRes.headers["x-accel-buffering"] = "no";
            });
          },
        },
      },
    },
  };
});
