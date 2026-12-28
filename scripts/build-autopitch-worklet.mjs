// Bundles the AutoPitch AudioWorklet (TypeScript + Pitchy + Rubber Band WASM glue)
// into a single self-contained module that audioWorklet.addModule() can load.
import { build } from "esbuild"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

await build({
  entryPoints: [path.join(root, "src/audio/autopitch/worklets/auto-pitch.worklet.ts")],
  outfile: path.join(root, "public/wasm/auto-pitch.worklet.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  minify: true,
  legalComments: "inline",
  banner: {
    js: "/*! Souflee Studio AutoPitch worklet. Rubber Band Library 4.0.0 (c) 2007-2024 Particular Programs Ltd., GPL v2 / commercial licence - see /wasm/RUBBERBAND-LICENSE.txt. Pitchy 4.1.0 (MIT). */",
  },
  logLevel: "info",
})
