// Bundles the AutoPitch AudioWorklet (YIN pitch detector + overlap-add pitch shifter)
// into a single self-contained module that audioWorklet.addModule() can load. No WASM is fetched.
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
    js: "/*! Bunnify AutoPitch worklet: YIN pitch detection + Hann overlap-add pitch shifting. */",
  },
  logLevel: "info",
})
