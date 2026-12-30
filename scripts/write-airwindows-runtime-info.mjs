#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import createAirwindowsFx from "../public/wasm/airwindows_fx.mjs";

const sourceCommit = process.env.AIRWINDOWS_SOURCE_COMMIT;
if (!sourceCommit || !/^[0-9a-f]{40}$/i.test(sourceCommit)) {
  throw new Error("AIRWINDOWS_SOURCE_COMMIT must be a pinned 40-character SHA.");
}
const module = await createAirwindowsFx();
const count = module._wasm_fx_algorithm_count();
if (!Number.isInteger(count) || count < 400) throw new Error("Unexpected Airwindows runtime size: " + count);
const algorithms = [];
for (let i = 0; i < count; i++) {
  const name = module.UTF8ToString(module._wasm_fx_algorithm_name(i));
  if (!name) throw new Error("Airwindows returned an empty algorithm name at " + i);
  algorithms.push(name);
}
if (new Set(algorithms).size !== algorithms.length) throw new Error("Duplicate Airwindows runtime algorithm names.");
const metadata = {
  engine: "Airwindows Headless WebAssembly",
  abi: "WEB_FX_ABI_V1",
  sourceRepository: "https://github.com/signalsandsorcery/airwindows-wasm-headless",
  sourceCommit,
  license: "MIT",
  buildMode: "headless-wasm-only",
  jucePlugin: false,
  rackPlugin: false,
  algorithmCount: algorithms.length,
  algorithms,
};
await writeFile(new URL("../public/wasm/airwindows-build-info.json", import.meta.url), JSON.stringify(metadata, null, 2) + "\n");
console.log("Wrote exact Airwindows WASM registry: " + algorithms.length + " processors.");
