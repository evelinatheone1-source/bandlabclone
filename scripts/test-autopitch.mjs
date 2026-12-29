import { build } from "esbuild"

const result = await build({
  entryPoints: [
    "src/audio/autopitch/AdaptivePitchController.test.ts",
    "src/audio/autopitch/PitchContourAnalyzer.test.ts",
    "src/audio/airwindows/catalog.test.ts",
  ],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  outdir: "/virtual/autopitch-tests",
  write: false,
})

for (const output of result.outputFiles) {
  if (!output.text) throw new Error("AutoPitch test bundle was not generated")
  await import(`data:text/javascript;base64,${Buffer.from(output.text).toString("base64")}`)
}
