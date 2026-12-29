import { build } from "esbuild"

const result = await build({
  entryPoints: ["src/audio/autopitch/AdaptivePitchController.test.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  write: false,
})

const source = result.outputFiles[0]?.text
if (!source) throw new Error("AutoPitch test bundle was not generated")
await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`)
