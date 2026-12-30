import assert from "node:assert/strict"
import { AIRWINDOWS_PLUGINS, AIRWINDOWS_PLUGIN_BY_ID } from "./catalog"

assert.equal(AIRWINDOWS_PLUGINS.length, 528, "catalog must contain the 528 shipped Airwindows processors")
assert.equal(AIRWINDOWS_PLUGIN_BY_ID.size, AIRWINDOWS_PLUGINS.length, "plugin identifiers must be unique")
assert.ok(AIRWINDOWS_PLUGIN_BY_ID.has("PurestDrive"), "catalog must include PurestDrive")
assert.ok(AIRWINDOWS_PLUGIN_BY_ID.has("Galactic"), "catalog must include Galactic")
for (const plugin of AIRWINDOWS_PLUGINS) {
  assert.ok(plugin.id.length > 0, "every plugin needs an identifier")
  for (const parameter of plugin.parameters) {
    assert.ok(parameter.id.length > 0, `${plugin.id} parameter needs an identifier`)
    assert.ok(Number.isFinite(parameter.default), `${plugin.id}.${parameter.id} default must be finite`)
    assert.ok(parameter.default >= 0 && parameter.default <= 1, `${plugin.id}.${parameter.id} default must be normalized`)
  }
}
console.log("Airwindows catalog tests passed (528 plug-ins)")
